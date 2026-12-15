import { describe, expect, it } from 'vitest'
import { summarize } from '../src/engine'
import {
  compareSnapshots,
  isSnapshot,
  makeSnapshot,
  sourceShare,
  type Snapshot,
} from '../src/snapshots'
import type { Quote, Source } from '../src/types'

const hashA = 'a'.repeat(64)
const hashB = 'b'.repeat(64)

function source(overrides: Partial<Source> = {}): Source {
  return {
    id: 'source-1',
    name: 'Design work',
    payer: 'North Studio',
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
    to: 'CAD',
    rate: '1.37',
    date: '2026-12-01',
    origin: 'central bank',
    ...overrides,
  }
}

function snapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    id: 'record-1',
    month: '2026-12',
    currency: 'USD',
    kind: 'observed',
    sample: false,
    total: '40000',
    leading: '30000',
    leader: hashA,
    payerShare: 0.75,
    coverage: 0.8,
    expenseKey: null,
    scenarioKey: null,
    fxKey: null,
    ...overrides,
  }
}

describe('makeSnapshot', () => {
  it('keeps recurring totals, leaders, and payer shares separate from extras', async () => {
    const summary = summarize(
      [
        source({
          id: 'salary',
          name: 'Salary',
          payer: 'North Studio',
          amount: 30_000n,
        }),
        source({
          id: 'contract',
          name: 'Contract',
          payer: 'North Studio',
          amount: 10_000n,
          enabled: false,
        }),
        source({ id: 'bonus', amount: 90_000n, frequency: 'bonus' }),
      ],
      'USD',
      50_000n,
    )

    const observed = await makeSnapshot(
      summary,
      '2026-12',
      'observed',
      false,
      [],
    )
    const scenario = await makeSnapshot(
      summary,
      '2026-12',
      'scenario',
      false,
      [],
    )

    expect(observed.total).toBe('40000')
    expect(observed.leading).toBe('30000')
    expect(observed.leader).toMatch(/^[0-9a-f]{64}$/)
    expect(observed.payerShare).toBe(1)
    expect(observed.coverage).toBe(0.8)
    expect(observed.scenarioKey).toBeNull()
    expect(scenario.total).toBe('30000')
    expect(scenario.leading).toBe('30000')
    expect(scenario.payerShare).toBe(1)
    expect(scenario.coverage).toBe(0.6)
    expect(scenario.scenarioKey).toMatch(/^[0-9a-f]{64}$/)
    expect(observed.expenseKey).toBe(scenario.expenseKey)
    expect(summary.extras).toHaveLength(1)
    expect(isSnapshot(observed)).toBe(true)
    expect(isSnapshot(scenario)).toBe(true)
    expect(JSON.stringify(observed)).not.toContain('Salary')
    expect(JSON.stringify(observed)).not.toContain('North Studio')
    expect(JSON.stringify(observed)).not.toContain('bonus')
  })

  it('uses normalized name and payer fingerprints for re-entered sources', async () => {
    const first = summarize(
      [
        source({
          id: 'first',
          name: '  Design   Work ',
          payer: ' NORTH STUDIO ',
          amount: 20_000n,
        }),
      ],
      'USD',
      null,
    )
    const reentered = summarize(
      [
        source({
          id: 'second',
          name: 'design work',
          payer: 'north studio',
          amount: 20_000n,
        }),
      ],
      'USD',
      null,
    )

    const firstSnapshot = await makeSnapshot(
      first,
      '2026-12',
      'observed',
      false,
      [],
    )
    const secondSnapshot = await makeSnapshot(
      reentered,
      '2027-01',
      'observed',
      false,
      [],
    )
    expect(firstSnapshot.leader).toBe(secondSnapshot.leader)
  })

  it('uses stable source ids for demo leader fingerprints across translated labels', async () => {
    const english = summarize(
      [
        source({
          id: 'demo-income-1',
          name: 'Consulting',
          payer: 'Studio',
          amount: 20_000n,
        }),
      ],
      'USD',
      null,
    )
    const spanish = summarize(
      [
        source({
          id: 'demo-income-1',
          name: 'Consultoría',
          payer: 'Estudio',
          amount: 20_000n,
        }),
      ],
      'USD',
      null,
    )

    const first = await makeSnapshot(english, '2026-12', 'observed', true, [])
    const second = await makeSnapshot(spanish, '2027-01', 'observed', true, [])
    expect(first.leader).toBe(second.leader)
  })

  it('leaves leader unknown when top rows tie or cannot be identified', async () => {
    const tied = summarize(
      [
        source({ id: 'a', name: 'A', payer: 'Payer A', amount: 10_000n }),
        source({ id: 'b', name: 'B', payer: 'Payer B', amount: 10_000n }),
      ],
      'USD',
      null,
    )
    const blankIdentity = summarize(
      [source({ id: 'a', name: ' ', payer: ' ', amount: 10_000n })],
      'USD',
      null,
    )

    expect(
      (await makeSnapshot(tied, '2026-12', 'observed', false, [])).leader,
    ).toBeNull()
    expect(
      (await makeSnapshot(blankIdentity, '2026-12', 'observed', false, []))
        .leader,
    ).toBeNull()
  })

  it('hashes expense assumptions, disabled sources, and exchange history without storing their text', async () => {
    const summary = summarize(
      [
        source({
          id: 'disabled',
          name: 'Private Client',
          payer: 'Secret Payer',
          amount: 20_000n,
          enabled: false,
        }),
        source({
          id: 'active',
          name: 'Active Work',
          payer: 'Other',
          amount: 30_000n,
        }),
      ],
      'USD',
      25_000n,
    )
    const history = [quote()]
    const result = await makeSnapshot(
      summary,
      '2026-12',
      'scenario',
      false,
      history,
    )
    const changedSource = await makeSnapshot(
      summarize(
        [
          source({
            id: 'disabled',
            name: 'Private Client',
            payer: 'Secret Payer',
            amount: 20_000n,
          }),
          source({
            id: 'active',
            name: 'Active Work',
            payer: 'Other',
            amount: 30_000n,
          }),
        ],
        'USD',
        25_000n,
      ),
      '2026-12',
      'scenario',
      false,
      [quote({ rate: '1.38' })],
    )

    expect(result.expenseKey).toMatch(/^[0-9a-f]{64}$/)
    expect(result.scenarioKey).toMatch(/^[0-9a-f]{64}$/)
    expect(result.fxKey).toMatch(/^[0-9a-f]{64}$/)
    expect(result.scenarioKey).not.toBe(changedSource.scenarioKey)
    expect(result.fxKey).not.toBe(changedSource.fxKey)
    const stored = JSON.stringify(result)
    expect(stored).not.toContain('Private Client')
    expect(stored).not.toContain('Secret Payer')
    expect(stored).not.toContain('1.37')
    expect(stored).not.toContain('central bank')
  })

  it('hashes exchange history independent of its input order', async () => {
    const summary = summarize([source({ amount: 10_000n })], 'USD', null)
    const first = await makeSnapshot(summary, '2026-12', 'observed', false, [
      quote(),
      quote({ date: '2026-11-01' }),
    ])
    const reversed = await makeSnapshot(summary, '2026-12', 'observed', false, [
      quote({ date: '2026-11-01' }),
      quote(),
    ])
    expect(first.fxKey).toBe(reversed.fxKey)
  })

  it('validates the month and currency against the current catalog', async () => {
    const summary = summarize([source({ amount: 10_000n })], 'USD', null)
    await expect(
      makeSnapshot(summary, '2026-13', 'observed', false, []),
    ).rejects.toThrow(/month/i)
    await expect(
      makeSnapshot(
        { ...summary, currency: 'ZZZ' },
        '2026-12',
        'observed',
        false,
        [],
      ),
    ).rejects.toThrow()
  })
})

describe('sourceShare', () => {
  it('returns the leading source ratio and null when total income is zero', () => {
    expect(sourceShare(snapshot())).toBe(0.75)
    expect(
      sourceShare(
        snapshot({ total: '0', leading: '0', leader: null, payerShare: null }),
      ),
    ).toBeNull()
  })
})

describe('compareSnapshots', () => {
  it('calculates b minus a and identifies a declining leader with growing remainder', () => {
    const result = compareSnapshots(
      snapshot({ total: '40000', leading: '30000' }),
      snapshot({ month: '2027-01', total: '35000', leading: '20000' }),
    )
    expect(result).toEqual({
      reason: null,
      changes: [],
      driver: 'both',
      totalDelta: -5_000n,
      leadingDelta: -10_000n,
      otherDelta: 5_000n,
    })
  })

  it('classifies growth of other sources when the leader is unchanged', () => {
    const result = compareSnapshots(
      snapshot({ total: '40000', leading: '30000' }),
      snapshot({ total: '50000', leading: '30000' }),
    )
    expect(result.driver).toBe('growth')
    expect(result.totalDelta).toBe(10_000n)
    expect(result.otherDelta).toBe(10_000n)
  })

  it('classifies a lower leader without growth in the remainder as decline', () => {
    const result = compareSnapshots(
      snapshot({ total: '40000', leading: '30000' }),
      snapshot({ total: '35000', leading: '25000' }),
    )
    expect(result.driver).toBe('decline')
    expect(result.otherDelta).toBe(0n)
  })

  it('reports stable, higher, and changed leader cases from source shares', () => {
    expect(
      compareSnapshots(
        snapshot({ total: '40000', leading: '30000' }),
        snapshot({ total: '80000', leading: '60000' }),
      ).driver,
    ).toBe('stable')

    expect(
      compareSnapshots(
        snapshot({ total: '40000', leading: '30000' }),
        snapshot({ total: '45000', leading: '40000' }),
      ).driver,
    ).toBe('higher')

    expect(
      compareSnapshots(
        snapshot({ total: '40000', leading: '30000' }),
        snapshot({ total: '50000', leading: '35000', leader: hashB }),
      ).driver,
    ).toBe('changedLeader')
    expect(
      compareSnapshots(
        snapshot({ total: '40000', leading: '30000', leader: null }),
        snapshot({ total: '50000', leading: '35000', leader: null }),
      ).driver,
    ).toBe('changedLeader')
  })

  it('uses zero when either month has no income', () => {
    const result = compareSnapshots(
      snapshot({ total: '0', leading: '0', leader: null, payerShare: null }),
      snapshot(),
    )
    expect(result.driver).toBe('zero')
  })

  it('returns no deltas or driver for mismatched currencies, kinds, or sample status', () => {
    for (const [a, b, reason] of [
      [snapshot(), snapshot({ currency: 'CAD' }), 'currency'],
      [snapshot(), snapshot({ kind: 'scenario', scenarioKey: hashA }), 'kind'],
      [snapshot(), snapshot({ sample: true }), 'sample'],
    ] as const) {
      const result = compareSnapshots(a, b)
      expect(result.reason).toBe(reason)
      expect(result.totalDelta).toBeNull()
      expect(result.leadingDelta).toBeNull()
      expect(result.otherDelta).toBeNull()
      expect(result.driver).toBeNull()
    }
  })

  it('keeps deltas but withholds attribution when source or FX assumptions change', () => {
    const changedSources = compareSnapshots(
      snapshot({ kind: 'scenario', scenarioKey: hashA }),
      snapshot({ kind: 'scenario', scenarioKey: hashB, total: '50000' }),
    )
    expect(changedSources.changes).toEqual(['sources'])
    expect(changedSources.totalDelta).toBe(10_000n)
    expect(changedSources.driver).toBeNull()

    const changedFx = compareSnapshots(
      snapshot({ fxKey: hashA }),
      snapshot({ fxKey: hashB, total: '50000' }),
    )
    expect(changedFx.changes).toEqual(['fx'])
    expect(changedFx.driver).toBeNull()
  })

  it('reports expense assumption changes while preserving income attribution', () => {
    const result = compareSnapshots(
      snapshot({ expenseKey: hashA }),
      snapshot({ expenseKey: hashB, total: '50000' }),
    )
    expect(result.changes).toEqual(['expenses'])
    expect(result.driver).toBe('growth')
  })
})

describe('isSnapshot', () => {
  it('accepts exact schema values with catalog currencies and valid ratios', () => {
    expect(isSnapshot(snapshot())).toBe(true)
    expect(
      isSnapshot(snapshot({ currency: 'CAD', payerShare: 1, coverage: 2.5 })),
    ).toBe(true)
  })

  it('rejects extra fields, unknown currencies, malformed hashes, and invalid ratios', () => {
    expect(isSnapshot({ ...snapshot(), label: 'income' })).toBe(false)
    expect(isSnapshot(snapshot({ currency: 'ZZZ' }))).toBe(false)
    expect(isSnapshot(snapshot({ leader: 'not-a-hash' }))).toBe(false)
    expect(isSnapshot(snapshot({ payerShare: 1.01 }))).toBe(false)
    expect(isSnapshot(snapshot({ payerShare: Number.NaN }))).toBe(false)
    expect(isSnapshot(snapshot({ coverage: -0.1 }))).toBe(false)
    expect(isSnapshot(snapshot({ coverage: Number.POSITIVE_INFINITY }))).toBe(
      false,
    )
  })

  it('rejects malformed months, monetary strings, and kind/key mismatches', () => {
    expect(isSnapshot(snapshot({ month: '2026-00' }))).toBe(false)
    expect(isSnapshot(snapshot({ month: '2026-2' }))).toBe(false)
    expect(isSnapshot(snapshot({ total: '040000' }))).toBe(false)
    expect(isSnapshot(snapshot({ leading: '50000' }))).toBe(false)
    expect(isSnapshot(snapshot({ kind: 'scenario' }))).toBe(false)
    expect(isSnapshot(snapshot({ kind: 'observed', scenarioKey: hashA }))).toBe(
      false,
    )
  })
})
