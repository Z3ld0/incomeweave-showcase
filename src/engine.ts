import type {
  Group,
  Needs,
  Quote,
  Resources,
  Row,
  Source,
  Summary,
} from './types'
import { digits } from './money'

const monthlyFactors: Record<Source['frequency'], readonly [bigint, bigint]> = {
  weekly: [13n, 3n],
  biweekly: [13n, 6n],
  twiceMonthly: [2n, 1n],
  monthly: [1n, 1n],
  quarterly: [1n, 3n],
  yearly: [1n, 12n],
  bonus: [0n, 1n],
  once: [0n, 1n],
}

function roundRatio(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) throw new RangeError('denominator must be positive')

  const quotient = numerator / denominator
  const remainder = numerator % denominator
  if ((remainder < 0n ? -remainder : remainder) * 2n < denominator)
    return quotient
  return quotient + (numerator < 0n ? -1n : 1n)
}

function ratio(numerator: bigint, denominator: bigint): number {
  if (numerator <= 0n || denominator <= 0n) return 0

  const whole = numerator / denominator
  if (whole > BigInt(Number.MAX_SAFE_INTEGER)) return Number.MAX_VALUE

  const remainder = numerator % denominator
  const precision = 1_000_000_000_000_000n
  const fraction =
    Number((remainder * precision) / denominator) / Number(precision)
  return Number(whole) + fraction
}

function share(numerator: bigint, denominator: bigint): number {
  return Math.min(1, ratio(numerator, denominator))
}

function validDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || month < 1 || month > 12 || day < 1) return false

  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const monthLengths = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return day <= monthLengths[month - 1]
}

function parseRate(value: string): { numerator: bigint; scale: bigint } {
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) {
    throw new TypeError('rate must be a positive canonical decimal')
  }

  const [integerPart, fractionPart = ''] = value.split('.')
  const numerator = BigInt(`${integerPart}${fractionPart}`)
  if (numerator <= 0n) throw new RangeError('rate must be positive')
  return { numerator, scale: 10n ** BigInt(fractionPart.length) }
}

/** Converts an amount between currencies using a quote expressed as target units per source unit. */
export function convert(value: bigint, quote: Quote): bigint {
  const from = quote.from.trim().toUpperCase()
  const to = quote.to.trim().toUpperCase()
  if (!from || !to) throw new TypeError('quote currencies are required')
  if (!validDate(quote.date))
    throw new TypeError('quote date must be a valid YYYY-MM-DD date')
  if (!quote.origin.trim()) throw new TypeError('quote origin is required')

  const fromDigits = digits(from)
  const toDigits = digits(to)
  if (
    !Number.isSafeInteger(fromDigits) ||
    fromDigits < 0 ||
    !Number.isSafeInteger(toDigits) ||
    toDigits < 0
  ) {
    throw new RangeError('currency digits must be a non-negative safe integer')
  }

  const { numerator, scale } = parseRate(quote.rate)
  const sourceScale = 10n ** BigInt(fromDigits)
  const targetScale = 10n ** BigInt(toDigits)
  return roundRatio(value * numerator * targetScale, scale * sourceScale)
}

/** Returns the rounded monthly equivalent in the currency's minor units. */
export function monthly(source: Source): bigint {
  const [numerator, denominator] = monthlyFactors[source.frequency]
  return roundRatio(source.amount * numerator, denominator)
}

export function summarize(
  sources: Source[],
  currency: string,
  essentials: bigint | null,
): Summary {
  const currencyKey = currency.trim().toUpperCase()
  const selected = sources.filter(
    (source) => source.currency.trim().toUpperCase() === currencyKey,
  )
  const extras = selected.filter(
    (source) => source.frequency === 'bonus' || source.frequency === 'once',
  )
  const recurring = selected.filter(
    (source) => source.frequency !== 'bonus' && source.frequency !== 'once',
  )

  const monthlyValues = recurring.map((source) => monthly(source))
  const total = monthlyValues.reduce((sum, value) => sum + value, 0n)
  const current = recurring.reduce(
    (sum, source, index) => sum + (source.enabled ? monthlyValues[index] : 0n),
    0n,
  )
  const lost = total - current

  const rows: Row[] = recurring.map((source, index) => {
    const amount = monthlyValues[index]
    return {
      ...source,
      monthly: amount,
      share: share(amount, total),
      currentShare: source.enabled ? share(amount, current) : 0,
    }
  })

  const grouped = new Map<string, Group>()
  recurring.forEach((source, index) => {
    const payer = source.payer.trim()
    const normalized = payer.toLowerCase()
    const key = normalized ? `payer:${normalized}` : `empty:${index}`
    const amount = monthlyValues[index]
    const existing = grouped.get(key)
    if (existing) {
      existing.monthly += amount
      if (source.enabled) existing.current += amount
    } else {
      grouped.set(key, {
        payer,
        monthly: amount,
        current: source.enabled ? amount : 0n,
        share: 0,
        currentShare: 0,
      })
    }
  })

  const groups = [...grouped.values()]
  for (const group of groups) {
    group.share = share(group.monthly, total)
    group.currentShare = share(group.current, current)
  }

  const coverage =
    essentials !== null && essentials > 0n ? ratio(current, essentials) : null
  const baselineCoverage =
    essentials !== null && essentials > 0n ? ratio(total, essentials) : null
  const gap =
    essentials === null
      ? null
      : essentials > current
        ? essentials - current
        : 0n

  return {
    currency,
    rows,
    groups,
    extras,
    total,
    current,
    lost,
    essentials,
    coverage,
    baselineCoverage,
    gap,
  }
}

function skillSet(value: string): Set<string> {
  return new Set(
    value
      .split(',')
      .map((skill) => skill.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function assess(
  resources: Resources,
  needs: Needs,
): {
  missing: ('skills' | 'hours' | 'capital')[]
  incompatible: ('skills' | 'hours' | 'capital')[]
} {
  const missing: ('skills' | 'hours' | 'capital')[] = []
  const incompatible: ('skills' | 'hours' | 'capital')[] = []

  const availableSkills = skillSet(resources.skills)
  const neededSkills = skillSet(needs.skills)
  if ([...neededSkills].some((skill) => !availableSkills.has(skill)))
    missing.push('skills')

  if (resources.hours === null || !Number.isFinite(resources.hours)) {
    missing.push('hours')
  } else if (Number.isFinite(needs.hours) && resources.hours < needs.hours) {
    incompatible.push('hours')
  }

  if (resources.capital === null) {
    missing.push('capital')
  } else if (resources.capital < needs.capital) {
    incompatible.push('capital')
  }

  return { missing, incompatible }
}
