import { digits } from './money'

export type CashEntry = {
  id: string
  kind: 'receipt' | 'expense'
  status: 'expected' | 'recorded'
  date: string
  amount: bigint
  currency: string
}

export type DelayInput = {
  currency: string
  opening: bigint
  entries: CashEntry[]
  receiptId: string
  delay: 15 | 30 | 60 | string
}

export type CashResult = {
  firstDeficitWeek: string | null
  minimum: bigint
  reserve: bigint
  days: { date: string; income: bigint; expenses: bigint; balance: bigint }[]
}

type ParsedDate = { year: number; month: number; day: number }

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/
const millisecondsPerDay = 86_400_000

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
}

function parseDate(value: string): ParsedDate {
  if (typeof value !== 'string')
    throw new TypeError('date must use YYYY-MM-DD format')
  const match = datePattern.exec(value)
  if (!match) throw new TypeError('date must use YYYY-MM-DD format')

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    throw new RangeError(`invalid calendar date: ${value}`)
  }

  const monthLengths = [
    31,
    isLeapYear(year) ? 29 : 28,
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
  if (day > monthLengths[month - 1])
    throw new RangeError(`invalid calendar date: ${value}`)
  return { year, month, day }
}

function ordinal(date: ParsedDate): number {
  const value = new Date(0)
  value.setUTCHours(0, 0, 0, 0)
  value.setUTCFullYear(date.year, date.month - 1, date.day)
  return value.getTime() / millisecondsPerDay
}

function formatOrdinal(dayNumber: number): string {
  const value = new Date(dayNumber * millisecondsPerDay)
  const year = value.getUTCFullYear()
  if (year < 1 || year > 9999)
    throw new RangeError('date is outside the YYYY-MM-DD calendar range')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  const day = String(value.getUTCDate()).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${month}-${day}`
}

function shiftDate(value: string, days: number): string {
  return formatOrdinal(ordinal(parseDate(value)) + days)
}

function mondayOf(value: string): string {
  const dayNumber = ordinal(parseDate(value))
  const weekday = new Date(dayNumber * millisecondsPerDay).getUTCDay()
  const daysSinceMonday = (weekday + 6) % 7
  return formatOrdinal(dayNumber - daysSinceMonday)
}

function normalizeCurrency(value: string): string {
  if (typeof value !== 'string' || !value.trim())
    throw new TypeError('currency is required')
  return value.trim().toUpperCase()
}

function validateInput(input: DelayInput): { due: CashEntry; delayed: string } {
  if (!input || typeof input !== 'object')
    throw new TypeError('delay input is required')
  if (typeof input.opening !== 'bigint')
    throw new TypeError('opening balance is required')
  if (!Array.isArray(input.entries)) throw new TypeError('entries are required')

  const currency = normalizeCurrency(input.currency)
  digits(currency)
  const ids = new Set<string>()
  let hasExpense = false
  let due: CashEntry | undefined

  for (const entry of input.entries) {
    if (!entry || typeof entry !== 'object')
      throw new TypeError('entry data is incomplete')
    if (typeof entry.id !== 'string' || !entry.id.trim())
      throw new TypeError('entry id is required')
    if (ids.has(entry.id))
      throw new RangeError(`duplicate entry id: ${entry.id}`)
    ids.add(entry.id)
    if (entry.kind !== 'receipt' && entry.kind !== 'expense')
      throw new TypeError('entry kind is invalid')
    if (entry.status !== 'expected' && entry.status !== 'recorded')
      throw new TypeError('entry status is invalid')
    if (typeof entry.amount !== 'bigint' || entry.amount <= 0n)
      throw new TypeError('entry amount must be a positive bigint')
    if (normalizeCurrency(entry.currency) !== currency)
      throw new RangeError(
        'entry currency differs from the simulation currency',
      )
    parseDate(entry.date)
    if (entry.kind === 'expense') hasExpense = true
    if (entry.id === input.receiptId) due = entry
  }

  if (!input.entries.length) throw new TypeError('entries are required')
  if (!hasExpense) throw new RangeError('at least one expense is required')
  if (typeof input.receiptId !== 'string' || !input.receiptId.trim() || !due) {
    throw new TypeError('selected receipt is missing')
  }
  if (due.kind !== 'receipt')
    throw new TypeError('selected entry is not a receipt')
  if (due.status !== 'expected')
    throw new RangeError('a recorded receipt cannot be delayed')

  let delayed: string
  if (typeof input.delay === 'number') {
    if (input.delay !== 15 && input.delay !== 30 && input.delay !== 60) {
      throw new RangeError('delay must be 15, 30, or 60 days')
    }
    delayed = shiftDate(due.date, input.delay)
  } else if (typeof input.delay === 'string') {
    parseDate(input.delay)
    if (input.delay <= due.date)
      throw new RangeError('manual delay date must be later than the due date')
    delayed = input.delay
  } else {
    throw new TypeError('delay is required')
  }

  return { due, delayed }
}

function simulate(
  opening: bigint,
  entries: CashEntry[],
  include: (entry: CashEntry) => boolean,
  moveReceipt: { id: string; date: string } | null,
): CashResult {
  // Opening cash applies before the first date entered, even if that receipt moves.
  let start = entries[0].date
  const grouped = new Map<string, { income: bigint; expenses: bigint }>()
  for (const movement of entries) {
    if (movement.date < start) start = movement.date
    if (!include(movement)) continue
    const date =
      moveReceipt?.id === movement.id ? moveReceipt.date : movement.date
    const totals = grouped.get(date) ?? { income: 0n, expenses: 0n }
    if (movement.kind === 'receipt') totals.income += movement.amount
    else totals.expenses += movement.amount
    grouped.set(date, totals)
  }

  const orderedDates = [...grouped.keys()].sort()
  const days: CashResult['days'] = []
  let balance = opening
  let minimum = opening
  let firstDeficitWeek: string | null = opening < 0n ? mondayOf(start) : null

  // Days with no movements cannot change the closing balance.
  for (const date of orderedDates) {
    const totals = grouped.get(date)!
    balance += totals.income - totals.expenses
    if (balance < minimum) minimum = balance
    if (balance < 0n && firstDeficitWeek === null)
      firstDeficitWeek = mondayOf(date)
    days.push({ date, ...totals, balance })
  }

  return {
    firstDeficitWeek,
    minimum,
    reserve: minimum < 0n ? -minimum : 0n,
    days,
  }
}

/** Compares the expected cash flow with one delayed receipt and recorded movements. */
export function simulateDelay(input: DelayInput): {
  due: string
  delayed: string
  expected: CashResult
  late: CashResult
  recorded: CashResult
} {
  const { due, delayed } = validateInput(input)
  const includeAll = () => true
  const includeRecorded = (entry: CashEntry) => entry.status === 'recorded'

  return {
    due: due.date,
    delayed,
    expected: simulate(input.opening, input.entries, includeAll, null),
    late: simulate(input.opening, input.entries, includeAll, {
      id: due.id,
      date: delayed,
    }),
    recorded: simulate(input.opening, input.entries, includeRecorded, null),
  }
}
