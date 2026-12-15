import { describe, expect, it } from 'vitest'
import { assess, convert, monthly, summarize } from '../src/engine'
import type { Quote, Source } from '../src/types'

function source(overrides: Partial<Source> = {}): Source {
  return {
    id: 'one',
    name: 'Income',
    payer: 'Employer',
    currency: 'USD',
    amount: 0n,
    frequency: 'monthly',
    hours: 0,
    stability: 'high',
    enabled: true,
    kind: 0,
    ...overrides,
  }
}

function quote(overrides: Partial<Quote> = {}): Quote {
  return {
    from: 'USD',
    to: 'USD',
    rate: '1',
    date: '2026-12-15',
    origin: 'test fixture',
    ...overrides,
  }
}

describe('monthly', () => {
  it('normalizes recurring frequencies to monthly minor units', () => {
    const amount = 12_000n
    const cases = [
      ['weekly', 52_000n],
      ['biweekly', 26_000n],
      ['twiceMonthly', 24_000n],
      ['monthly', 12_000n],
      ['quarterly', 4_000n],
      ['yearly', 1_000n],
    ] as const

    for (const [frequency, expected] of cases) {
      expect(monthly(source({ amount, frequency }))).toBe(expected)
    }
  })

  it('rounds fractional minor units to the nearest unit, with ties away from zero', () => {
    expect(monthly(source({ amount: 3n, frequency: 'biweekly' }))).toBe(7n)
    expect(monthly(source({ amount: -3n, frequency: 'biweekly' }))).toBe(-7n)
    expect(monthly(source({ amount: 1n, frequency: 'quarterly' }))).toBe(0n)
  })

  it('returns zero for non-recurring bonus and one-off frequencies', () => {
    expect(monthly(source({ amount: 99_999n, frequency: 'bonus' }))).toBe(0n)
    expect(monthly(source({ amount: 99_999n, frequency: 'once' }))).toBe(0n)
  })
})

describe('summarize', () => {
  it('calculates a 75 percent share and updates current totals when a source is disabled', () => {
    const incomes = [
      source({ id: 'a', amount: 30_000n, payer: 'Main', enabled: true }),
      source({ id: 'b', amount: 10_000n, payer: 'Side', enabled: true }),
    ]
    const allEnabled = summarize(incomes, 'USD', 50_000n)
    expect(allEnabled.total).toBe(40_000n)
    expect(allEnabled.current).toBe(40_000n)
    expect(allEnabled.rows[0]?.share).toBe(0.75)
    expect(allEnabled.rows[0]?.currentShare).toBe(0.75)
    expect(allEnabled.coverage).toBe(0.8)
    expect(allEnabled.gap).toBe(10_000n)

    const oneDisabled = summarize(
      [{ ...incomes[0], enabled: false }, incomes[1]],
      'USD',
      50_000n,
    )
    expect(oneDisabled.total).toBe(40_000n)
    expect(oneDisabled.current).toBe(10_000n)
    expect(oneDisabled.lost).toBe(30_000n)
    expect(oneDisabled.rows[0]?.currentShare).toBe(0)
    expect(oneDisabled.rows[1]?.currentShare).toBe(1)
  })

  it('groups shared payers after trimming and case-folding, while blank payers stay independent', () => {
    const result = summarize(
      [
        source({ id: 'a', amount: 10_000n, payer: ' Acme ' }),
        source({ id: 'b', amount: 20_000n, payer: 'acme', enabled: false }),
        source({ id: 'c', amount: 1_000n, payer: '  ' }),
        source({ id: 'd', amount: 2_000n, payer: '' }),
      ],
      'USD',
      null,
    )

    expect(result.groups).toHaveLength(3)
    expect(result.groups[0]?.payer).toBe('Acme')
    expect(result.groups[0]?.monthly).toBe(30_000n)
    expect(result.groups[0]?.current).toBe(10_000n)
    expect(result.groups[0]?.share).toBeCloseTo(30_000 / 33_000, 14)
    expect(result.groups[0]?.currentShare).toBeCloseTo(10_000 / 13_000, 14)
    expect(
      result.groups.slice(1).map(({ payer, monthly }) => [payer, monthly]),
    ).toEqual([
      ['', 1_000n],
      ['', 2_000n],
    ])
  })

  it('keeps bonuses and one-offs in extras and out of recurring totals', () => {
    const bonus = source({ id: 'bonus', amount: 500_000n, frequency: 'bonus' })
    const oneOff = source({ id: 'once', amount: 100_000n, frequency: 'once' })
    const result = summarize(
      [source({ amount: 25_000n }), bonus, oneOff],
      'USD',
      null,
    )

    expect(result.total).toBe(25_000n)
    expect(result.current).toBe(25_000n)
    expect(result.rows).toHaveLength(1)
    expect(result.extras).toEqual([bonus, oneOff])
  })

  it('filters amounts by currency without mixing currency units', () => {
    const result = summarize(
      [
        source({ id: 'usd', amount: 10_000n, currency: 'USD' }),
        source({ id: 'usd-case', amount: 5_000n, currency: ' usd ' }),
        source({ id: 'cad', amount: 90_000n, currency: 'CAD' }),
      ],
      'usd',
      20_000n,
    )

    expect(result.currency).toBe('usd')
    expect(result.total).toBe(15_000n)
    expect(result.rows.map(({ id }) => id)).toEqual(['usd', 'usd-case'])
    expect(result.coverage).toBe(0.75)
  })

  it('keeps zero totals and zero essentials finite', () => {
    const zeroIncome = summarize([source({ amount: 0n })], 'USD', 10_000n)
    expect(zeroIncome.total).toBe(0n)
    expect(zeroIncome.rows[0]?.share).toBe(0)
    expect(zeroIncome.coverage).toBe(0)
    expect(Number.isNaN(zeroIncome.coverage)).toBe(false)

    const zeroNeed = summarize([source({ amount: 0n })], 'USD', 0n)
    expect(zeroNeed.coverage).toBeNull()
    expect(zeroNeed.baselineCoverage).toBeNull()
    expect(zeroNeed.gap).toBe(0n)
  })

  it('allows coverage above one and reports no gap after essentials are met', () => {
    const result = summarize([source({ amount: 30_000n })], 'USD', 10_000n)
    expect(result.coverage).toBe(3)
    expect(result.baselineCoverage).toBe(3)
    expect(result.gap).toBe(0n)
  })

  it('returns null coverage and gap when essentials are not supplied', () => {
    const result = summarize([source({ amount: 10_000n })], 'USD', null)
    expect(result.coverage).toBeNull()
    expect(result.baselineCoverage).toBeNull()
    expect(result.gap).toBeNull()
  })
})

describe('convert', () => {
  it('converts between currencies using each currency minor-unit precision', () => {
    expect(
      convert(12_345n, quote({ from: 'USD', to: 'JPY', rate: '150.25' })),
    ).toBe(18_548n)
    expect(convert(1n, quote({ from: 'JPY', to: 'USD', rate: '0.5' }))).toBe(
      50n,
    )
  })

  it('rounds half minor units away from zero', () => {
    expect(convert(1n, quote({ rate: '0.5' }))).toBe(1n)
    expect(convert(-1n, quote({ rate: '0.5' }))).toBe(-1n)
  })

  it('accepts a leap day and rejects malformed or impossible dates', () => {
    expect(convert(100n, quote({ date: '2024-02-29' }))).toBe(100n)
    for (const date of [
      '2025-02-29',
      '2026-13-01',
      '2026-12-00',
      '2026-2-15',
      '2026-12-15T00:00:00Z',
    ]) {
      expect(() => convert(100n, quote({ date }))).toThrow(/date/i)
    }
  })

  it('requires a non-empty quote origin and currencies', () => {
    expect(() => convert(100n, quote({ origin: '  ' }))).toThrow(/origin/i)
    expect(() => convert(100n, quote({ from: ' ', to: 'USD' }))).toThrow(
      /currencies/i,
    )
  })

  it('accepts only positive canonical decimal rates', () => {
    for (const rate of [
      '0',
      '0.0',
      '-1',
      '+1',
      '.5',
      '01',
      '1.',
      '1,25',
      '1e2',
      ' 1 ',
    ]) {
      expect(() => convert(100n, quote({ rate }))).toThrow()
    }
    expect(convert(100n, quote({ rate: '0.125' }))).toBe(13n)
  })
})

describe('assess', () => {
  it('matches required skills without case sensitivity and reports missing skills', () => {
    expect(
      assess(
        { skills: 'TypeScript, Research', hours: 40, capital: 20_000n },
        { skills: 'typescript, DESIGN', hours: 20, capital: 10_000n },
      ),
    ).toEqual({ missing: ['skills'], incompatible: [] })
  })

  it('separates absent capacity from insufficient hours and capital', () => {
    expect(
      assess(
        { skills: '', hours: null, capital: null },
        { skills: '', hours: 8, capital: 500n },
      ),
    ).toEqual({ missing: ['hours', 'capital'], incompatible: [] })

    expect(
      assess(
        { skills: '', hours: 5, capital: 400n },
        { skills: '', hours: 8, capital: 500n },
      ),
    ).toEqual({ missing: [], incompatible: ['hours', 'capital'] })
  })

  it('accepts capacity that equals or exceeds requirements', () => {
    expect(
      assess(
        { skills: ' Design, design, Data ', hours: 50, capital: 1_000n },
        { skills: 'DATA, DESIGN', hours: 8, capital: 500n },
      ),
    ).toEqual({ missing: [], incompatible: [] })
  })
})
