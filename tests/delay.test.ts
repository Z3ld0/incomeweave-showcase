import { describe, expect, it } from 'vitest'
import { simulateDelay } from '../src/delay'
import type { CashEntry, DelayInput } from '../src/delay'

function entry(overrides: Partial<CashEntry> = {}): CashEntry {
  return {
    id: 'receipt-main',
    kind: 'receipt',
    status: 'expected',
    date: '2026-03-02',
    amount: 0n,
    currency: 'USD',
    ...overrides,
  }
}

function input(overrides: Partial<DelayInput> = {}): DelayInput {
  return {
    currency: 'USD',
    opening: 0n,
    entries: [
      entry({ amount: 1_000n }),
      entry({
        id: 'expense-1',
        kind: 'expense',
        date: '2026-03-06',
        amount: 500n,
      }),
    ],
    receiptId: 'receipt-main',
    delay: 15,
    ...overrides,
  }
}

describe('simulateDelay', () => {
  it('moves only the chosen expected receipt across a month and year boundary', () => {
    const result = simulateDelay(
      input({
        opening: 1_000n,
        entries: [
          entry({ date: '2025-12-31', amount: 3_000n }),
          entry({
            id: 'expense-new-year',
            kind: 'expense',
            date: '2026-01-02',
            amount: 4_500n,
          }),
          entry({
            id: 'expense-recorded',
            kind: 'expense',
            status: 'recorded',
            date: '2026-01-03',
            amount: 100n,
          }),
        ],
      }),
    )

    expect(result.due).toBe('2025-12-31')
    expect(result.delayed).toBe('2026-01-15')
    expect(result.expected.days).toHaveLength(3)
    expect(result.expected.days[0]).toEqual({
      date: '2025-12-31',
      income: 3_000n,
      expenses: 0n,
      balance: 4_000n,
    })
    expect(result.expected.days[1]).toEqual({
      date: '2026-01-02',
      income: 0n,
      expenses: 4_500n,
      balance: -500n,
    })
    expect(result.expected.minimum).toBe(-600n)
    expect(result.expected.reserve).toBe(600n)
    expect(result.expected.firstDeficitWeek).toBe('2025-12-29')

    expect(result.late.days.at(-1)).toEqual({
      date: '2026-01-15',
      income: 3_000n,
      expenses: 0n,
      balance: -600n,
    })
    expect(result.late.minimum).toBe(-3_600n)
    expect(result.late.reserve).toBe(3_600n)
    expect(result.late.firstDeficitWeek).toBe('2025-12-29')

    expect(result.recorded.days).toEqual([
      { date: '2026-01-03', income: 0n, expenses: 100n, balance: 900n },
    ])
    expect(result.recorded.minimum).toBe(900n)
    expect(result.recorded.reserve).toBe(0n)
    expect(result.recorded.firstDeficitWeek).toBeNull()
  })

  it('aggregates two receipts in one week and preserves exact bigint balances', () => {
    const result = simulateDelay(
      input({
        opening: 0n,
        entries: [
          entry({ date: '2026-03-02', amount: 9_007_199_254_741_007_001n }),
          entry({ id: 'receipt-second', date: '2026-03-04', amount: 2_000n }),
          entry({
            id: 'expense',
            kind: 'expense',
            date: '2026-03-06',
            amount: 9_007_199_254_743_009_001n,
          }),
        ],
        delay: 30,
      }),
    )

    expect(result.delayed).toBe('2026-04-01')
    expect(
      result.expected.days.find(({ date }) => date === '2026-03-04'),
    ).toEqual({
      date: '2026-03-04',
      income: 2_000n,
      expenses: 0n,
      balance: 9_007_199_254_741_009_001n,
    })
    expect(
      result.expected.days.find(({ date }) => date === '2026-03-06')?.balance,
    ).toBe(-2_000_000n)
    expect(result.expected.minimum).toBe(-2_000_000n)
    expect(result.late.minimum).toBe(-9_007_199_254_743_007_001n)
    expect(result.late.reserve).toBe(9_007_199_254_743_007_001n)
  })

  it('uses the exact manual date and requires it to be strictly later', () => {
    const result = simulateDelay(input({ delay: '2026-04-20' }))
    expect(result.delayed).toBe('2026-04-20')
    expect(result.late.days.at(-1)?.date).toBe('2026-04-20')
    expect(() => simulateDelay(input({ delay: '2026-03-02' }))).toThrow(
      /later/i,
    )
    expect(() => simulateDelay(input({ delay: '2026-03-01' }))).toThrow(
      /later/i,
    )
  })

  it('supports leap days and rejects invalid or timezone-bearing dates', () => {
    const result = simulateDelay(
      input({
        entries: [
          entry({ date: '2024-02-29', amount: 100n }),
          entry({
            id: 'expense-leap',
            kind: 'expense',
            date: '2024-03-01',
            amount: 50n,
          }),
        ],
        delay: 15,
      }),
    )
    expect(result.due).toBe('2024-02-29')
    expect(result.delayed).toBe('2024-03-15')
    expect(() =>
      simulateDelay(
        input({
          entries: [
            entry({ date: '2025-02-29', amount: 100n }),
            entry({
              id: 'expense',
              kind: 'expense',
              date: '2025-03-01',
              amount: 50n,
            }),
          ],
        }),
      ),
    ).toThrow(/invalid calendar date/i)
    expect(() =>
      simulateDelay(
        input({
          entries: [
            entry({ date: '2026-03-02T00:00:00Z', amount: 100n }),
            entry({
              id: 'expense',
              kind: 'expense',
              date: '2026-03-06',
              amount: 50n,
            }),
          ],
        }),
      ),
    ).toThrow(/YYYY-MM-DD/i)
  })

  it('includes a negative opening in the minimum and reserve', () => {
    const result = simulateDelay(
      input({
        opening: -500n,
        entries: [
          entry({ date: '2026-04-01', amount: 700n }),
          entry({
            id: 'expense',
            kind: 'expense',
            date: '2026-04-02',
            amount: 100n,
          }),
        ],
      }),
    )
    expect(result.expected.minimum).toBe(-500n)
    expect(result.expected.reserve).toBe(500n)
    expect(result.expected.firstDeficitWeek).toBe('2026-03-30')
  })

  it('computes 15, 30, and 60 calendar days without timezone conversion', () => {
    const base = input({
      entries: [
        entry({ date: '2024-02-29', amount: 1n }),
        entry({
          id: 'expense',
          kind: 'expense',
          date: '2024-03-01',
          amount: 1n,
        }),
      ],
    })
    expect(simulateDelay({ ...base, delay: 15 }).delayed).toBe('2024-03-15')
    expect(simulateDelay({ ...base, delay: 30 }).delayed).toBe('2024-03-30')
    expect(simulateDelay({ ...base, delay: 60 }).delayed).toBe('2024-04-29')
  })

  it('compares the same opening date when the earliest payment moves to a later week', () => {
    const result = simulateDelay(
      input({
        opening: -100n,
        entries: [
          entry({ amount: 500n }),
          entry({
            id: 'paid',
            kind: 'expense',
            date: '2026-03-12',
            amount: 200n,
            status: 'recorded',
          }),
        ],
      }),
    )
    for (const series of [result.expected, result.late, result.recorded])
      expect(series.firstDeficitWeek).toBe('2026-03-02')
    expect(result.late.reserve).toBe(300n)
    expect(result.expected.reserve).toBe(100n)
  })

  it('nets receipts and expenses at day end and never creates recurring movements', () => {
    const result = simulateDelay(
      input({
        delay: '2099-12-31',
        entries: [
          entry({ id: 'expense', kind: 'expense', amount: 500n }),
          entry({ id: 'other', amount: 300n, status: 'recorded' }),
          entry({ amount: 200n }),
        ],
      }),
    )
    expect(result.expected.days).toEqual([
      { date: '2026-03-02', income: 500n, expenses: 500n, balance: 0n },
    ])
    expect(result.expected.reserve).toBe(0n)
    expect(result.late.reserve).toBe(200n)
    expect(result.late.days).toHaveLength(2)
  })

  it('rejects incomplete data, missing expenses, and a missing selected receipt', () => {
    expect(() => simulateDelay(input({ entries: [] }))).toThrow(/entries/i)
    expect(() =>
      simulateDelay(
        input({
          entries: [entry({ amount: 1n })],
        }),
      ),
    ).toThrow(/expense/i)
    expect(() => simulateDelay(input({ receiptId: 'missing' }))).toThrow(
      /selected receipt/i,
    )
  })

  it('rejects duplicate IDs, mismatched currencies, and attempts to delay recorded receipts', () => {
    expect(() =>
      simulateDelay(
        input({
          entries: [
            entry({ amount: 100n }),
            entry({ id: 'receipt-main', kind: 'expense', amount: 50n }),
          ],
        }),
      ),
    ).toThrow(/duplicate/i)

    expect(() =>
      simulateDelay(
        input({
          entries: [
            entry({ amount: 100n }),
            entry({
              id: 'expense',
              kind: 'expense',
              currency: 'CAD',
              amount: 50n,
            }),
          ],
        }),
      ),
    ).toThrow(/currency/i)

    expect(() =>
      simulateDelay(
        input({
          entries: [
            entry({ status: 'recorded', amount: 100n }),
            entry({ id: 'expense', kind: 'expense', amount: 50n }),
          ],
        }),
      ),
    ).toThrow(/recorded/i)
  })

  it('rejects a selected expense and unsupported numeric delay', () => {
    expect(() =>
      simulateDelay(
        input({
          receiptId: 'expense',
          entries: [
            entry({ id: 'receipt', amount: 100n }),
            entry({ id: 'expense', kind: 'expense', amount: 50n }),
          ],
        }),
      ),
    ).toThrow(/not a receipt/i)
    expect(() =>
      simulateDelay(input({ delay: 45 as DelayInput['delay'] })),
    ).toThrow(/15, 30, or 60/i)
  })
})
