import { DownloadSimple, TrendDown, TrendUp } from '@phosphor-icons/react'
import { copy } from './i18n'
import { monthlyCopy } from './monthly-copy'
import { compareSnapshots, sourceShare, type Snapshot } from './snapshots'
import { money, decimal, percent } from './money'
import { download } from './report'
import type { Locale } from './types'

export function monthName(month: string, l: Locale) {
  return new Intl.DateTimeFormat(l, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(month + '-01T00:00:00Z'))
}

export function Comparison({
  l,
  a,
  b,
}: {
  l: Locale
  a: Snapshot
  b?: Snapshot
}) {
  const m = monthlyCopy(l),
    t = copy(l)
  const diff = b ? compareSnapshots(a, b) : null
  const comparable = !!diff && !diff.reason
  const notes: string[] = []
  if (diff && b) {
    if (diff.reason)
      notes.push(m[diff.reason === 'kind' ? 'kindMismatch' : diff.reason])
    else {
      for (const item of diff.changes) notes.push(m[item])
      if (diff.driver) notes.push(m[diff.driver])
      if (
        diff.totalDelta !== null &&
        diff.totalDelta < 0n &&
        diff.driver !== 'zero'
      )
        notes.push(m.lower)
      if (b.payerShare === 1) notes.push(m.single)
    }
  }
  if (a.coverage === null || b?.coverage === null) notes.push(m.noExpenses)

  const asPercent = (n: number | null) => (n === null ? '—' : percent(n, l))
  const all = b ? [a, b] : [a]
  // ISO codes stay visible in the column headings, even on a narrow screen.
  function amount(n: bigint, currency: string) {
    return money(n, currency, l).replace(
      new RegExp('\\s*' + currency + '\\s*'),
      '',
    )
  }
  const metrics = [
    { label: m.source, values: all.map(sourceShare) },
    { label: m.payer, values: all.map((s) => s.payerShare) },
    { label: m.coverage, values: all.map((s) => s.coverage) },
  ]
  const amounts = [
    {
      label: m.total,
      values: all.map((s) => BigInt(s.total)),
      change: diff?.totalDelta,
    },
    {
      label: m.leading,
      values: all.map((s) => BigInt(s.leading)),
      change: diff?.leadingDelta,
    },
    {
      label: m.rest,
      values: all.map((s) => BigInt(s.total) - BigInt(s.leading)),
      change: diff?.otherDelta,
    },
  ]
  function pointChange([x, y]: (number | null)[]) {
    if (!comparable || x == null || y == null) return '—'
    const change = (y - x) * 100
    const fmt = new Intl.NumberFormat(l, {
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    })
    return fmt.format(change) + ' ' + m.unit
  }
  function exportPair() {
    const rows = all.map((item, i) => ({
      [m.month]: item.month,
      [t.currency]: item.currency,
      [m.kind]: m[item.kind] + (item.sample ? ' · ' + t.demo : ''),
      ...Object.fromEntries(
        metrics.map((row) => [row.label, asPercent(row.values[i])]),
      ),
      ...Object.fromEntries(
        amounts.map((row) => [
          row.label,
          decimal(row.values[i], item.currency),
        ]),
      ),
    }))
    const sections = [{ title: m.title, rows }]
    if (comparable)
      sections.push({
        title: m.delta,
        rows: [
          {
            [t.currency]: a.currency,
            ...Object.fromEntries(
              metrics.map((row) => [row.label, pointChange(row.values)]),
            ),
            ...Object.fromEntries(
              amounts.map((row) => [
                row.label,
                row.change == null ? '—' : decimal(row.change, a.currency),
              ]),
            ),
          },
        ],
      })
    if (notes.length)
      sections.push({ title: m.why, rows: [{ [m.why]: notes.join(' ') }] })
    download(
      {
        lang: l,
        title: 'IncomeWeave · ' + m.title,
        author: 'Yediel Cojuc',
        sections,
      },
      'json',
    )
  }

  return (
    <>
      <div className="mw-results" aria-live="polite">
        {diff && notes.length > 0 && (
          <div className={'mw-reading' + (diff.reason ? ' mw-warning' : '')}>
            <h3>{m.why}</h3>
            <p>{notes.join(' ')}</p>
          </div>
        )}
        <table className={'mw-table' + (!b ? ' mw-single' : '')}>
          <thead>
            <tr>
              <td></td>
              {all.map((s) => (
                <th key={s.id} scope="col">
                  {monthName(s.month, l)}
                  <small>{s.currency}</small>
                </th>
              ))}
              {comparable && (
                <th scope="col">
                  {m.delta}
                  <small>{a.currency}</small>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {metrics.map(({ label, values }, i) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((n, j) => (
                  <td key={j}>
                    {n === null ? (
                      <span aria-label={m.undefined}>—</span>
                    ) : (
                      <>
                        {asPercent(n)}
                        {i < 2 && (
                          <span className="mw-scale" aria-hidden="true">
                            <span style={{ width: n * 100 + '%' }} />
                          </span>
                        )}
                      </>
                    )}
                  </td>
                ))}
                {comparable && <td>{pointChange(values)}</td>}
              </tr>
            ))}
            {amounts.map(({ label, values, change }, i) => (
              <tr key={label} className={i === 0 ? 'mw-income' : 'mw-detail'}>
                <th scope="row">{label}</th>
                {values.map((n, j) => (
                  <td key={j}>{amount(n, all[j].currency)}</td>
                ))}
                {comparable && change != null && (
                  <td>
                    {i === 0 &&
                      change !== 0n &&
                      (change < 0n ? (
                        <TrendDown aria-hidden="true" />
                      ) : (
                        <TrendUp aria-hidden="true" />
                      ))}
                    {change > 0n ? '+' : ''}
                    {amount(change, a.currency)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {comparable && <p className="mw-caption">{m.points}</p>}
        {!b && (
          <p className="mw-caption">
            {m.one} {notes.join(' ')}
          </p>
        )}
      </div>
      {b && (
        <button
          type="button"
          className="text-btn mw-export"
          onClick={exportPair}
        >
          <DownloadSimple />
          {m.export} · JSON
        </button>
      )}
    </>
  )
}
