import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  CalendarPlus,
  CalendarCheck,
  ArrowRight,
  Trash,
} from '@phosphor-icons/react'
import { copy } from './i18n'
import { Dialog, Field } from './forms'
import { monthlyCopy } from './monthly-copy'
import { makeSnapshot, type Snapshot } from './snapshots'
import {
  readSaved,
  sameMonth,
  saveOnDevice,
  snapshotKey,
} from './snapshot-store'
import { money } from './money'
import { Comparison, monthName } from './Comparison'
import type { Plan } from './model'
import type { Locale, Quote, Summary } from './types'
import './monthly.css'

type Basis = { l: Locale; summary: Summary; sample: boolean; history: Quote[] }
type SaveProps = Basis & {
  data: Snapshot[]
  saved: Snapshot[] | null
  close: () => void
  save: (item: Snapshot, keep: boolean, old?: Snapshot) => void
}

function SaveMonthly({
  l,
  summary,
  sample,
  history,
  data,
  saved,
  close,
  save,
}: SaveProps) {
  const m = monthlyCopy(l),
    t = copy(l)
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(
    String(today.getMonth() + 1).padStart(2, '0'),
  )
  const [year, setYear] = useState(String(today.getFullYear()))
  const [kind, setKind] = useState<Snapshot['kind']>(
    summary.rows.some((s) => !s.enabled) ? 'scenario' : 'observed',
  )
  const [keep, setKeep] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const key = {
    month: year + '-' + month,
    kind,
    currency: summary.currency,
    sample,
  }
  const old = data.find((s) => sameMonth(s, key))
  const oldLocal = saved?.find((s) => sameMonth(s, key))
  const fmt = new Intl.DateTimeFormat(l, { month: 'long' })
  const active = useRef(true)
  useEffect(
    () => () => {
      active.current = false
    },
    [],
  )
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending) return
    if (!/^\d{4}$/.test(year) || Number(year) === 0) return setError(m.invalid)
    setPending(true)
    try {
      const next = await makeSnapshot(summary, key.month, kind, sample, history)
      if (active.current) save(next, keep, oldLocal)
    } catch {
      setPending(false)
      setError(m.failed)
    }
  }
  return (
    <Dialog title={m.save} close={close} t={t}>
      <form noValidate autoComplete="off" onSubmit={submit} className="mw-form">
        <div className="mw-date">
          <Field title={m.month}>
            <select
              name="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={String(i + 1).padStart(2, '0')}>
                  {fmt.format(new Date(today.getFullYear(), i, 1))}
                </option>
              ))}
            </select>
          </Field>
          <Field title={m.year}>
            <input
              name="year"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </Field>
        </div>
        <Field title={m.kind}>
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as Snapshot['kind'])}
          >
            <option value="observed">{m.observed}</option>
            <option value="scenario">{m.scenario}</option>
          </select>
        </Field>
        <p>{kind === 'observed' ? m.basis : m.active}</p>
        <div className="mw-amount">
          <span>
            {m.total}
            {sample ? ' · ' + t.demo : ''}
          </span>
          <strong>
            {money(
              kind === 'observed' ? summary.total : summary.current,
              summary.currency,
              l,
            )}
          </strong>
        </div>
        <label className="mw-check">
          <input
            type="checkbox"
            name="device"
            checked={keep}
            disabled={saved === null}
            onChange={(e) => setKeep(e.target.checked)}
          />
          {m.device}
        </label>
        <p>{saved === null ? m.unavailable : m.privacy}</p>
        {old && (
          <p className="mw-warning">
            {m.existing} {oldLocal && !keep ? m.removing : ''}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="form-buttons">
          <button type="button" className="btn ghost" onClick={close}>
            {t.cancel}
          </button>
          <button type="submit" className="btn bright" disabled={pending}>
            {old ? m.replace : t.save}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function useSnapshots() {
  const [tab, setTab] = useState<Snapshot[]>([])
  const [saved, setSaved] = useState(readSaved)
  const [picks, pick] = useState<string[]>([])
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === snapshotKey || event.key === null) setSaved(readSaved())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  // A restored record can shadow the same month for this session only.
  const visible = (saved ?? []).filter((s) => !tab.some((t) => sameMonth(t, s)))
  const data = [...tab, ...visible].sort((a, b) =>
    a.month.localeCompare(b.month),
  )
  function restore(incoming: Snapshot[]) {
    const ids = new Set([...tab, ...(saved ?? [])].map((s) => s.id))
    const records = incoming.map((s) =>
      ids.has(s.id) ? { ...s, id: crypto.randomUUID() } : s,
    )
    const kept = tab.filter((t) => !records.some((s) => sameMonth(s, t)))
    setTab([...kept, ...records])
    const selected = records.slice(-2)
    if (selected.length === 1) {
      const first = selected[0]
      const rest = data.filter((s) => !sameMonth(s, first))
      const neighbour = rest.findLast((s) => s.month < first.month) ?? rest[0]
      if (neighbour) selected.push(neighbour)
    }
    pick(selected.map((s) => s.id))
  }
  return { data, saved, setSaved, tab, setTab, picks, pick, restore }
}

export default function Monthly(
  props: Basis & {
    plan: Plan | null
    explore: () => void
    schedule: () => void
    snapshots: ReturnType<typeof useSnapshots>
  },
) {
  const { l, plan, explore, schedule } = props
  const m = monthlyCopy(l),
    t = copy(l)
  const [modal, show] = useState<'save' | 'erase' | null>(null)
  const { data, saved, setSaved, tab, setTab, picks, pick } = props.snapshots
  const [failed, setFailed] = useState(false)
  const panel = useRef<HTMLElement>(null)
  function close() {
    show(null)
    setFailed(false)
  }
  const picked = data.filter((s) => picks.includes(s.id))
  const [a, b] = picked.length === 2 ? picked : data.slice(-2)

  function save(item: Snapshot, keep: boolean, old?: Snapshot) {
    if (keep || old) setSaved(saveOnDevice(item, keep, old))
    const others = tab.filter((s) => !sameMonth(s, item))
    setTab(keep ? others : [...others, item])
    const rest = data.filter((s) => !sameMonth(s, item))
    const previous = rest.findLast((s) => s.month < item.month) ?? rest[0]
    pick(previous ? [previous.id, item.id] : [item.id])
    close()
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: 'start' }),
    )
  }
  function erase() {
    setTab([])
    try {
      if (saved === null || saved.length) localStorage.removeItem(snapshotKey)
      setSaved([])
      pick([])
      close()
      panel.current?.focus()
    } catch {
      setFailed(true)
    }
  }
  function label(item: Snapshot) {
    return [
      monthName(item.month, l),
      item.currency,
      m[item.kind],
      item.sample ? t.demo : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  function selector(item: Snapshot, other?: Snapshot) {
    const stored = saved?.some((s) => s.id === item.id)
    return (
      <div className="mw-picker">
        {other ? (
          <Field title={item === a ? m.from : m.to}>
            <select
              value={item.id}
              name={item === a ? 'first' : 'second'}
              onChange={(e) => pick([e.target.value, other.id])}
            >
              {data.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === other.id}>
                  {label(s)}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <strong>{label(item)}</strong>
        )}
        <small>{stored ? m.saved : m.session}</small>
      </div>
    )
  }

  return (
    <section
      className="monthly"
      id="monthly"
      ref={panel}
      tabIndex={-1}
      aria-labelledby="mw-title"
    >
      <div className="mw-head">
        <div>
          <h2 id="mw-title">{m.title}</h2>
          {!a && <p>{m.empty}</p>}
        </div>
        <div className="mw-actions">
          <button
            type="button"
            className="btn mw-save"
            onClick={() => show('save')}
          >
            <CalendarPlus />
            {m.save}
          </button>
          {!a && (
            <button
              type="button"
              className="btn mw-schedule"
              onClick={schedule}
            >
              <CalendarCheck />
              {m.schedule}
            </button>
          )}
        </div>
      </div>
      {saved === null && (
        <p role="alert" className="error">
          {m.unavailable}
        </p>
      )}
      {a && (
        <>
          <div className="mw-pickers">
            {selector(a, b)}
            {b && selector(b, a)}
          </div>
          <Comparison l={l} a={a} b={b} />
        </>
      )}
      {(a || saved === null) && (
        <button
          type="button"
          className="text-btn mw-erase"
          onClick={() => show('erase')}
        >
          <Trash />
          {m.remove}
        </button>
      )}
      {a && (
        <div className="mw-foot">
          {plan ? (
            <p>{m.next}</p>
          ) : (
            <button type="button" className="text-btn" onClick={explore}>
              {m.create}
              <ArrowRight />
            </button>
          )}
          <button type="button" className="btn mw-schedule" onClick={schedule}>
            <CalendarCheck />
            {m.schedule}
          </button>
        </div>
      )}
      {modal === 'save' && (
        <SaveMonthly
          {...props}
          close={close}
          data={data}
          saved={saved}
          save={save}
        />
      )}
      {modal === 'erase' && (
        <Dialog title={m.remove} close={close} t={t}>
          <p>{m.confirm}</p>
          {failed && (
            <p role="alert" className="error">
              {m.eraseFailed}
            </p>
          )}
          <div className="form-buttons">
            <button type="button" className="btn ghost" onClick={close}>
              {t.cancel}
            </button>
            <button type="button" className="btn bright" onClick={erase}>
              {m.remove}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
