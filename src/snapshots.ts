import { digits } from './money'
import type { Quote, Summary } from './types'

export type Snapshot = {
  id: string
  month: string
  currency: string
  kind: 'observed' | 'scenario'
  sample: boolean
  total: string
  leading: string
  leader: string | null
  payerShare: number | null
  coverage: number | null
  expenseKey: string | null
  scenarioKey: string | null
  fxKey: string | null
}

type SnapshotComparison = {
  reason: 'currency' | 'kind' | 'sample' | null
  changes: ('expenses' | 'sources' | 'fx')[]
  driver:
    | 'zero'
    | 'changedLeader'
    | 'growth'
    | 'decline'
    | 'both'
    | 'stable'
    | 'higher'
    | null
  totalDelta: bigint | null
  leadingDelta: bigint | null
  otherDelta: bigint | null
}

const hashPattern = /^[0-9a-f]{64}$/
const monthPattern = /^(\d{4})-(0[1-9]|1[0-2])$/
const amountPattern = /^(?:0|-[1-9]\d*|[1-9]\d*)$/
const snapshotKeys = [
  'id',
  'month',
  'currency',
  'kind',
  'sample',
  'total',
  'leading',
  'leader',
  'payerShare',
  'coverage',
  'expenseKey',
  'scenarioKey',
  'fxKey',
] as const

function normalized(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
}

async function sha256(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

function sourceIdentity(
  row: Summary['rows'][number],
  sample: boolean,
): string | null {
  if (sample) {
    const id = normalized(row.id)
    return id ? JSON.stringify(['sample', id]) : null
  }

  const name = normalized(row.name)
  const payer = normalized(row.payer)
  return name && payer ? JSON.stringify(['source', name, payer]) : null
}

function scenarioIdentity(
  row: Summary['rows'][number],
  sample: boolean,
): string {
  return (
    sourceIdentity(row, sample) ?? JSON.stringify(['id', normalized(row.id)])
  )
}

function safeRatio(numerator: bigint, denominator: bigint): number | null {
  if (denominator <= 0n || numerator < 0n) return null
  const bounded = numerator > denominator ? denominator : numerator
  const scale = 1_000_000_000_000_000n
  return Number((bounded * scale) / denominator) / Number(scale)
}

function usableCoverage(value: number | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : null
}

function validMonth(value: string): boolean {
  const match = monthPattern.exec(value)
  return match !== null && Number(match[1]) > 0
}

function canonicalHistory(history: Quote[]): string[] {
  return history
    .map((quote) =>
      JSON.stringify([
        quote.from.trim().toUpperCase(),
        quote.to.trim().toUpperCase(),
        quote.rate,
        quote.date,
        normalized(quote.origin),
      ]),
    )
    .sort()
}

/** Builds a privacy-preserving monthly record from the current summary. */
export async function makeSnapshot(
  summary: Summary,
  month: string,
  kind: Snapshot['kind'],
  sample: boolean,
  history: Quote[],
): Promise<Snapshot> {
  if (!validMonth(month)) throw new TypeError('month must use YYYY-MM format')
  if (kind !== 'observed' && kind !== 'scenario')
    throw new TypeError('invalid snapshot kind')

  const currency = summary.currency.trim().toUpperCase()
  digits(currency)

  const includedRows =
    kind === 'scenario'
      ? summary.rows.filter((row) => row.enabled)
      : summary.rows
  const totalValue = kind === 'scenario' ? summary.current : summary.total
  const positiveRows = includedRows.filter((row) => row.monthly > 0n)
  const leadingValue = positiveRows.reduce(
    (maximum, row) => (row.monthly > maximum ? row.monthly : maximum),
    0n,
  )
  const leaders = positiveRows.filter((row) => row.monthly === leadingValue)
  let leader: string | null = null
  if (leadingValue > 0n && leaders.length === 1) {
    const identity = sourceIdentity(leaders[0], sample)
    if (identity !== null) leader = await sha256(`leader:v1:${identity}`)
  }

  const payerAmounts = summary.groups.map((group) =>
    kind === 'scenario' ? group.current : group.monthly,
  )
  const leadingPayer = payerAmounts.reduce(
    (maximum, amount) => (amount > maximum ? amount : maximum),
    0n,
  )
  const payerShare = safeRatio(leadingPayer, totalValue)

  let expenseKey: string | null = null
  if (summary.essentials !== null) {
    expenseKey = await sha256(
      `expenses:v1:${currency}:${summary.essentials.toString()}`,
    )
  }

  let scenarioKey: string | null = null
  if (kind === 'scenario') {
    const disabled = summary.rows
      .filter((row) => !row.enabled)
      .map((row) => scenarioIdentity(row, sample))
      .sort()
    scenarioKey = await sha256(`sources:v1:${JSON.stringify(disabled)}`)
  }

  let fxKey: string | null = null
  if (history.length > 0) {
    fxKey = await sha256(`fx:v1:${JSON.stringify(canonicalHistory(history))}`)
  }

  return {
    id: globalThis.crypto.randomUUID(),
    month,
    currency,
    kind,
    sample,
    total: totalValue.toString(),
    leading: leadingValue.toString(),
    leader,
    payerShare,
    coverage: usableCoverage(
      kind === 'scenario' ? summary.coverage : summary.baselineCoverage,
    ),
    expenseKey,
    scenarioKey,
    fxKey,
  }
}

/** Returns the leading source's share of income when the stored amounts support it. */
export function sourceShare(snapshot: Snapshot): number | null {
  if (
    !amountPattern.test(snapshot.total) ||
    !amountPattern.test(snapshot.leading)
  )
    return null
  const total = BigInt(snapshot.total)
  const leading = BigInt(snapshot.leading)
  if (total <= 0n || leading < 0n || leading > total) return null
  return safeRatio(leading, total)
}

function isNullableHash(value: unknown): value is string | null {
  return (
    value === null || (typeof value === 'string' && hashPattern.test(value))
  )
}

function isNullableRatio(
  value: unknown,
  maximumOne: boolean,
): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      (!maximumOne || value <= 1))
  )
}

/** Validates persisted snapshots against the current currency catalog and exact schema. */
export function isSnapshot(value: unknown): value is Snapshot {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return false
  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return false
  const keys = Reflect.ownKeys(value)
  if (
    keys.length !== snapshotKeys.length ||
    keys.some((key) => typeof key !== 'string')
  )
    return false
  if (
    !snapshotKeys.every((key) =>
      Object.prototype.hasOwnProperty.call(value, key),
    )
  )
    return false

  const record = value as Record<(typeof snapshotKeys)[number], unknown>
  if (typeof record.id !== 'string' || !record.id.trim()) return false
  if (typeof record.month !== 'string' || !validMonth(record.month))
    return false
  if (
    typeof record.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(record.currency)
  )
    return false
  try {
    digits(record.currency)
  } catch {
    return false
  }
  if (record.kind !== 'observed' && record.kind !== 'scenario') return false
  if (typeof record.sample !== 'boolean') return false
  if (typeof record.total !== 'string' || !amountPattern.test(record.total))
    return false
  if (typeof record.leading !== 'string' || !amountPattern.test(record.leading))
    return false
  const total = BigInt(record.total)
  const leading = BigInt(record.leading)
  if (leading < 0n || leading > (total > 0n ? total : 0n)) return false
  if (typeof record.leader !== 'string' && record.leader !== null) return false
  if (record.leader !== null && !hashPattern.test(record.leader)) return false
  if (total <= 0n && record.leader !== null) return false
  if (!isNullableRatio(record.payerShare, true)) return false
  if (total <= 0n && record.payerShare !== null) return false
  if (!isNullableRatio(record.coverage, false)) return false
  if (!isNullableHash(record.expenseKey) || !isNullableHash(record.fxKey))
    return false
  if (!isNullableHash(record.scenarioKey)) return false
  if (
    record.kind === 'scenario'
      ? typeof record.scenarioKey !== 'string'
      : record.scenarioKey !== null
  ) {
    return false
  }
  return true
}

function amount(value: string): bigint {
  if (!amountPattern.test(value))
    throw new TypeError('snapshot contains an invalid amount')
  return BigInt(value)
}

function nullComparison(
  reason: Exclude<SnapshotComparison['reason'], null>,
  changes: SnapshotComparison['changes'],
): SnapshotComparison {
  return {
    reason,
    changes,
    driver: null,
    totalDelta: null,
    leadingDelta: null,
    otherDelta: null,
  }
}

/** Compares b against a and withholds attribution when assumptions invalidate it. */
export function compareSnapshots(a: Snapshot, b: Snapshot): SnapshotComparison {
  const changes: SnapshotComparison['changes'] = []
  if (a.expenseKey !== b.expenseKey) changes.push('expenses')
  if (a.scenarioKey !== b.scenarioKey) changes.push('sources')
  if (a.fxKey !== b.fxKey) changes.push('fx')

  if (a.currency !== b.currency) return nullComparison('currency', changes)
  if (a.kind !== b.kind) return nullComparison('kind', changes)
  if (a.sample !== b.sample) return nullComparison('sample', changes)

  const beforeTotal = amount(a.total)
  const afterTotal = amount(b.total)
  const beforeLeading = amount(a.leading)
  const afterLeading = amount(b.leading)
  const totalDelta = afterTotal - beforeTotal
  const leadingDelta = afterLeading - beforeLeading
  const otherDelta = totalDelta - leadingDelta

  let driver: SnapshotComparison['driver']
  if (changes.includes('sources') || changes.includes('fx')) {
    driver = null
  } else if (beforeTotal <= 0n || afterTotal <= 0n) {
    driver = 'zero'
  } else if (!a.leader || !b.leader || a.leader !== b.leader) {
    driver = 'changedLeader'
  } else {
    const beforeShare = beforeLeading * afterTotal
    const afterShare = afterLeading * beforeTotal
    if (afterShare === beforeShare) {
      driver = 'stable'
    } else if (afterShare > beforeShare) {
      driver = 'higher'
    } else if (leadingDelta < 0n && otherDelta > 0n) {
      driver = 'both'
    } else if (otherDelta > 0n && leadingDelta >= 0n) {
      driver = 'growth'
    } else if (leadingDelta < 0n && otherDelta <= 0n) {
      driver = 'decline'
    } else {
      driver = 'stable'
    }
  }

  return { reason: null, changes, driver, totalDelta, leadingDelta, otherDelta }
}
