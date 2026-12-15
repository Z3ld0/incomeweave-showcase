import { summarize } from './engine'
import { copy, names } from './i18n'
import { decimal, money, numeric, percent, parseMoney } from './money'
import { localizedSources, milestones, type Plan, type Scenario } from './model'
import { frequencies, levels, type Locale, type Source } from './types'

type Entry = Record<string, string>
type Section = { title: string; rows: Entry[] }

export function report(
  l: Locale,
  maps: Scenario[],
  plan: Plan | null,
  demo: boolean,
) {
  const t = copy(l),
    n = names(l)
  const sections: Section[] = []
  for (const map of maps) {
    const c = map.currency,
      s = summarize(localizedSources(map, l), c, map.essentials)
    const amount = (value: bigint | null) =>
      value === null ? '—' : decimal(value, c)
    const detail = (a: Source) => ({
      [t.name]: a.name,
      [t.payer]: a.payer,
      [t.category]: n.categories[a.kind],
      [t.currency]: c,
      [t.net]: amount(a.amount),
      [t.frequency]: n.frequency[frequencies.indexOf(a.frequency)],
      [t.hours]: String(a.hours),
      [t.stability]: n.levels[levels.indexOf(a.stability)],
    })
    sections.push(
      {
        title: t.map + ' · ' + c,
        rows: [
          {
            [t.currency]: c,
            [t.total]: amount(s.total),
            [t.current]: amount(s.current),
            [t.lost]: amount(s.lost),
            [t.essentials]: amount(s.essentials),
            [t.coverage]: s.coverage === null ? '—' : percent(s.coverage, l),
            [t.gap]: amount(s.gap),
          },
        ],
      },
      {
        title: t.subtitle + ' · ' + c,
        rows: s.rows.map((a) => ({
          ...detail(a),
          [t.monthly]: amount(a.monthly),
          [t.active]: a.enabled ? t.active : t.off,
          [t.share]: percent(a.share, l),
          [t.currentShare]: percent(a.currentShare, l),
        })),
      },
      {
        title: t.payer + ' · ' + c,
        rows: s.groups.map((g) => ({
          [t.payer]: g.payer,
          [t.currency]: c,
          [t.monthly]: amount(g.monthly),
          [t.current]: amount(g.current),
          [t.share]: percent(g.share, l),
          [t.currentShare]: percent(g.currentShare, l),
        })),
      },
      {
        title: t.extras + ' · ' + c,
        rows: s.extras.map((a) => ({
          ...detail(a),
          [t.active]: a.enabled ? t.active : t.off,
        })),
      },
      {
        title: t.history + ' · ' + c,
        rows: map.history.map((q) => ({
          [t.currency]: q.from + ' → ' + q.to,
          [t.rate]: q.rate,
          [t.date]: q.date,
          [t.origin]: q.origin,
        })),
      },
    )
  }
  if (plan) {
    const a = plan.idea
    sections.push(
      {
        title: t.plan,
        rows: [
          {
            [t.category]: n.categories[a.kind],
            [t.currency]: plan.currency,
            [t.schedule]: plan.schedule,
            [t.hours]: numeric(a.hours, l),
            [t.weeks]: numeric(a.weeks, l),
            [t.cost]: decimal(a.capital, plan.currency),
            [t.cap]: decimal(plan.cap, plan.currency),
          },
        ],
      },
      {
        title: t.planTerms,
        rows: milestones(l, a).map(([milestone, criterion], i) => ({
          [t.month]: String(i + 1),
          [t.milestone]: milestone,
          [t.criterion]: criterion,
        })),
      },
    )
  }
  return {
    lang: l,
    title: 'IncomeWeave · ' + t.subtitle + (demo ? ' · ' + t.demo : ''),
    author: 'Yediel Cojuc',
    sections: sections.filter((section) => section.rows.length),
  }
}
function esc(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
export function printable(r: ReturnType<typeof report>) {
  const t = copy(r.lang)
  const moneyFields = [
    t.total,
    t.current,
    t.lost,
    t.essentials,
    t.gap,
    t.net,
    t.monthly,
    t.cost,
    t.cap,
  ]
  function printableCell(row: Entry, key: string) {
    const value = row[key],
      code = row[t.currency]
    if (code && moneyFields.includes(key) && value !== '—') {
      const amount = parseMoney(value, code, 'en-CA')
      if (amount !== null) return esc(money(amount, code, r.lang))
    }
    if (key === t.share || key === t.currentShare) {
      const ratio = Number.parseFloat(value.replace(',', '.'))
      if (Number.isFinite(ratio))
        return (
          esc(value) +
          '<svg height="5" width="100%" aria-hidden="true"><rect height="5" width="' +
          ratio +
          '%" fill="#9238a2"/></svg>'
        )
    }
    return esc(value)
  }
  const tables = r.sections
    .map(
      ({ title, rows }) =>
        '<section><h2>' +
        esc(title) +
        '</h2><table><thead><tr>' +
        Object.keys(rows[0])
          .map((s) => '<th>' + esc(s) + '</th>')
          .join('') +
        '</tr></thead><tbody>' +
        rows
          .map(
            (row) =>
              '<tr>' +
              Object.keys(row)
                .map((key) => '<td>' + printableCell(row, key) + '</td>')
                .join('') +
              '</tr>',
          )
          .join('') +
        '</tbody></table></section>',
    )
    .join('')
  return (
    '<!doctype html><html lang="' +
    r.lang +
    '"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    esc(r.title) +
    '</title><style>body{font:16px system-ui;margin:4%;color:#19131d}section{overflow:auto;padding-bottom:10px}h2{font-size:18px;color:#801965}th,td{text-align:left;padding:8px;border-bottom:1px solid #ddd;vertical-align:top}td svg{display:block;margin-top:5px}table{font-size:14px;width:100%;border-collapse:collapse}tr{break-inside:avoid}th{background:#f4effb} @media print{@page{size:landscape;margin:12mm}body{margin:0}section{overflow:visible}table{font-size:9pt}th,td{padding:4px;overflow-wrap:anywhere}}</style></head><body><h1>' +
    esc(r.title) +
    '</h1><p>' +
    r.author +
    '</p>' +
    tables +
    '</body></html>'
  )
}
export function download(
  r: ReturnType<typeof report>,
  format: 'html' | 'json',
) {
  const file = new Blob(
    [format === 'html' ? printable(r) : JSON.stringify(r, null, 2)],
    {
      type: format === 'html' ? 'text/html;charset=utf-8' : 'application/json',
    },
  )
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'IncomeWeave-' + r.lang + '.' + format
  document.body.append(link)
  link.click()
  link.remove()
  window.addEventListener('focus', () => URL.revokeObjectURL(link.href), {
    once: true,
  })
}
