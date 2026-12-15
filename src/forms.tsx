import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  CaretDown,
  Check,
  MagnifyingGlass,
  Trash,
  X,
} from '@phosphor-icons/react'
import { choose, copy, names, type Copy } from './i18n'
import {
  catalogDate,
  currencies,
  currencyNames,
  digits,
  featured,
  inputAmount,
  normalizeNumber,
  numeric,
  parseMoney,
} from './money'
import {
  frequencies,
  levels,
  type Locale,
  type Quote,
  type Source,
} from './types'

export function Dialog({
  title,
  close,
  children,
  t,
}: {
  title: string
  close: () => void
  children: ReactNode
  t: Copy
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-body">
        <div className="dialog-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-btn" onClick={close} aria-label={t.close}>
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
type EditorProps = {
  title: string
  locale: Locale
  close: () => void
  onSubmit: (data: FormData) => string | void
  children: ReactNode
  label?: string
  extra?: ReactNode
}
export function Editor({
  title,
  locale,
  close,
  onSubmit,
  children,
  label,
  extra,
}: EditorProps) {
  const [error, setError] = useState('')
  const t = copy(locale)
  return (
    <Dialog title={title} close={close} t={t}>
      <form
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          const result = onSubmit(new FormData(e.currentTarget))
          if (result) setError(result)
        }}
      >
        {children}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="form-buttons">
          {extra}
          <button type="button" className="btn ghost" onClick={close}>
            {t.cancel}
          </button>
          <button className="btn bright">{label ?? t.save}</button>
        </div>
      </form>
    </Dialog>
  )
}
export function Field({
  title,
  children,
  hint,
}: {
  title: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className="field">
      <span>{title}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}
export function textField(data: FormData, key: string) {
  return String(data.get(key) ?? '').trim()
}
export function readNumber(data: FormData, key: string, l: Locale) {
  const s = normalizeNumber(textField(data, key), l)
  return s !== null && Number.isFinite(Number(s)) ? Number(s) : null
}
export function exampleValue(code: string, l: Locale) {
  return inputAmount(1234n * 10n ** BigInt(digits(code)), code, l)
}
export function CurrencyList({
  locale,
  current,
  select,
}: {
  locale: Locale
  current: string
  select: (code: string) => void
}) {
  const t = copy(locale)
  const [query, setQuery] = useState('')
  const name = currencyNames(locale)
  function normalize(s: string) {
    return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
  }
  const list = currencies.filter((code) =>
    normalize(code + ' ' + name(code)).includes(normalize(query)),
  )
  const option = (code: string) => (
    <button
      type="button"
      key={code}
      className="currency-option"
      aria-pressed={code === current}
      onClick={() => select(code)}
    >
      <b>{code}</b>
      <span>{name(code)}</span>
      {code === current && <Check size={17} />}
    </button>
  )
  return (
    <div className="currency-list">
      <label className="search">
        <MagnifyingGlass size={19} />
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="currency-results" key={query}>
        {!query && <div className="featured">{featured.map(option)}</div>}
        <small>
          {t.others} · ISO 4217 · SIX {catalogDate}
        </small>
        {list.length ? (
          list.filter((code) => query || !featured.includes(code)).map(option)
        ) : (
          <p>{t.noMatches}</p>
        )}
      </div>
    </div>
  )
}
export function SourceEditor({
  l,
  code,
  source,
  close,
  save,
  remove,
}: {
  l: Locale
  code: string
  source?: Source
  close: () => void
  save: (value: Source) => void
  remove: () => void
}) {
  const [currency, setCurrency] = useState(code)
  const [search, setSearch] = useState(false)
  const [deleteMode, setDelete] = useState(false)
  const t = copy(l),
    n = names(l)
  if (deleteMode)
    return (
      <Editor
        title={t.remove}
        close={close}
        locale={l}
        onSubmit={remove}
        label={t.remove}
      >
        <p>{t.deleteNote}</p>
        <strong>{source?.name}</strong>
      </Editor>
    )
  return (
    <Editor
      title={source ? t.edit : t.add}
      close={close}
      locale={l}
      extra={
        source && (
          <button
            type="button"
            className="icon-btn red"
            aria-label={t.remove}
            onClick={() => setDelete(true)}
          >
            <Trash size={21} />
          </button>
        )
      }
      onSubmit={(data) => {
        const name = textField(data, 'name'),
          payer = textField(data, 'payer'),
          amount = parseMoney(textField(data, 'amount'), currency, l)
        const hours = readNumber(data, 'hours', l)
        if (amount === null || amount <= 0n)
          return t.positive + ' · ' + exampleValue(currency, l) + ' ' + currency
        if (!name || !payer || hours === null) return t.invalid
        save({
          id: source?.id ?? crypto.randomUUID(),
          name,
          payer,
          currency,
          amount,
          hours,
          enabled: source?.enabled ?? true,
          kind: Number(data.get('kind')),
          frequency: textField(data, 'frequency') as Source['frequency'],
          stability: textField(data, 'stability') as Source['stability'],
        })
      }}
    >
      <div className="pair">
        <Field title={t.name}>
          <input
            name="name"
            required
            defaultValue={source?.name}
            placeholder={n.demo[0]}
          />
        </Field>
        <Field title={t.category}>
          <select name="kind" defaultValue={source?.kind ?? 0}>
            {n.categories.map((item, i) => (
              <option key={i} value={i}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field title={t.payer} hint={t.groupTip}>
        <input
          required
          name="payer"
          defaultValue={source?.payer}
          placeholder="Orbe"
        />
      </Field>
      <div className="pair amount-pair">
        <Field title={t.net}>
          <input
            required
            name="amount"
            key={currency}
            inputMode="decimal"
            placeholder={exampleValue(currency, l)}
            defaultValue={source ? inputAmount(source.amount, currency, l) : ''}
          />
        </Field>
        <div className="field">
          <span>{t.currency}</span>
          <button
            type="button"
            className="input-btn"
            disabled={!!source}
            aria-expanded={search}
            aria-label={t.currency + ' ' + currency}
            onClick={() => setSearch(!search)}
          >
            {currency}
            {!source && <CaretDown />}
          </button>
        </div>
      </div>
      {search && (
        <CurrencyList
          locale={l}
          current={currency}
          select={(c) => {
            setCurrency(c)
            setSearch(false)
          }}
        />
      )}
      <Field title={t.frequency}>
        <select name="frequency" defaultValue={source?.frequency ?? 'monthly'}>
          {frequencies.map((f, i) => (
            <option key={f} value={f}>
              {n.frequency[i]}
            </option>
          ))}
        </select>
      </Field>
      <div className="pair">
        <Field title={t.stability}>
          <select name="stability" defaultValue={source?.stability ?? 'medium'}>
            {levels.map((a, i) => (
              <option key={a} value={a}>
                {n.levels[i]}
              </option>
            ))}
          </select>
        </Field>
        <Field title={t.hours}>
          <input
            required
            name="hours"
            inputMode="decimal"
            defaultValue={source ? numeric(source.hours, l) : '0'}
          />
        </Field>
      </div>
    </Editor>
  )
}
export function CurrencyChange({
  l,
  from,
  to,
  start,
  close,
  exchange,
}: {
  l: Locale
  from: string
  to: string
  start: () => void
  close: () => void
  exchange: (q: Quote) => boolean
}) {
  const t = copy(l)
  const [convert, setConvert] = useState(false)
  if (!convert)
    return (
      <Dialog title={t.change} close={close} t={t}>
        <strong>
          {from} → {to}
        </strong>
        <p>{t.currencyNote}</p>
        <div className="stack">
          <button className="btn bright" onClick={start}>
            {t.newMap} · {to}
          </button>
          <button className="btn" onClick={() => setConvert(true)}>
            {t.convert} · {from} → {to}
          </button>
        </div>
      </Dialog>
    )
  return (
    <Editor
      title={t.convert}
      locale={l}
      close={close}
      label={t.convert}
      onSubmit={(data) => {
        const rate = normalizeNumber(textField(data, 'rate'), l),
          date = textField(data, 'date'),
          origin = textField(data, 'origin')
        if (
          !rate ||
          !date ||
          !origin ||
          !exchange({ from, to, rate, date, origin })
        )
          return t.invalid
      }}
    >
      <p>{t.currencyNote}</p>
      <Field title={t.rate + ' · 1 ' + from + ' → ' + to}>
        <input
          name="rate"
          inputMode="decimal"
          placeholder={choose(l, '0.75', '0.75', '0,75')}
          required
        />
      </Field>
      <Field title={t.date}>
        <input name="date" type="date" required />
      </Field>
      <Field title={t.origin}>
        <input name="origin" required />
      </Field>
    </Editor>
  )
}
