import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Plus, Trash, WarningCircle } from '@phosphor-icons/react'
import { simulateDelay, type CashEntry, type CashResult } from './delay'
import { delayCopy } from './delay-copy'
import { Field } from './forms'
import { names } from './i18n'
import { inputAmount, money, parseMoney } from './money'
import { frequencies, type Locale, type Source } from './types'
import './delay.css'

type DelaySimulatorProps = {
  locale: Locale
  currency: string
  sources: Source[]
  onAdd: () => void
}

type MoneyDraft = {
  text: string
  locale: Locale
  currency: string
  parsed: bigint | null
}

type ReceiptDraft = {
  key: number
  sourceId: string
  date: string
  amount: MoneyDraft
  status: CashEntry['status']
}

type ExpenseDraft = {
  key: number
  date: string
  amount: MoneyDraft
  status: CashEntry['status']
}

type DelayMode = '15' | '30' | '60' | 'custom'
type Simulation = ReturnType<typeof simulateDelay>
type SimulationState = { value: Simulation; opening: bigint }
type ErrorKey =
  | 'errorSource'
  | 'errorDue'
  | 'errorDelayDate'
  | 'errorOpening'
  | 'errorPaymentAmount'
  | 'errorExpenseDate'
  | 'errorExpenseAmount'
  | 'errorReceiptSource'
  | 'errorReceiptDate'
  | 'errorReceiptAmount'
type FieldErrors = Record<string, ErrorKey>

function parseSignedMoney(text: string, currency: string, locale: Locale) {
  const value = text.trim()
  if (value.startsWith('-')) {
    const positive = parseMoney(value.slice(1), currency, locale)
    return positive === null ? null : -positive
  }
  return parseMoney(value, currency, locale)
}

function makeMoneyDraft(
  text: string,
  locale: Locale,
  currency: string,
  signed = false,
): MoneyDraft {
  return {
    text,
    locale,
    currency,
    parsed: signed
      ? parseSignedMoney(text, currency, locale)
      : parseMoney(text, currency, locale),
  }
}

function draftFromAmount(amount: bigint, locale: Locale, currency: string) {
  return makeMoneyDraft(inputAmount(amount, currency, locale), locale, currency)
}

function displayedAmount(draft: MoneyDraft, locale: Locale, currency: string) {
  if (draft.currency !== currency) return ''
  if (draft.parsed !== null && draft.locale !== locale)
    return inputAmount(draft.parsed, currency, locale)
  return draft.text
}

function parsedAmount(draft: MoneyDraft, currency: string, signed = false) {
  if (draft.currency !== currency) return null
  if (draft.parsed !== null) return draft.parsed
  return signed
    ? parseSignedMoney(draft.text, currency, draft.locale)
    : parseMoney(draft.text, currency, draft.locale)
}

function freshDateCheck(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

function formatDate(value: string, locale: Locale) {
  if (!freshDateCheck(value)) return value
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00.000Z`))
}

function formatWeek(monday: string, locale: Locale) {
  const from = new Date(monday + 'T12:00:00.000Z')
  const to = new Date(from)
  to.setUTCDate(to.getUTCDate() + 6)
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(from, to)
}

function mondayFor(value: string): string {
  const date = new Date(`${value}T12:00:00.000Z`)
  const offset = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - offset)
  return date.toISOString().slice(0, 10)
}

function groupedDays(days: CashResult['days']) {
  const groups = new Map<string, CashResult['days']>()
  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const week = mondayFor(day.date)
    groups.set(week, [...(groups.get(week) ?? []), day])
  }
  return [...groups.entries()]
}

function errorId(name: string, prefix: string) {
  return `${prefix}-error-${name.replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

function ScenarioLedger({
  scenario,
  name,
  currency,
  locale,
  copy,
}: {
  scenario: CashResult
  name: 'expected' | 'late' | 'recorded'
  currency: string
  locale: Locale
  copy: ReturnType<typeof delayCopy>
}) {
  const groups = groupedDays(scenario.days)
  return (
    <details className="delay-ledger" data-testid={`delay-ledger-${name}`}>
      <summary>{copy.dailyClosing}</summary>
      <p className="delay-ledgerNote">
        {copy.daysWithMovements} · {copy.weekStartsMonday}
      </p>
      {groups.length === 0 ? (
        <p className="delay-noDays">{copy.noDays}</p>
      ) : (
        <div className="delay-events">
          {groups.map(([week, days]) => (
            <div className="delay-week" key={week}>
              <strong>
                {copy.weekOf} {formatDate(week, locale)}
              </strong>
              {days.map((day) => (
                <div
                  key={day.date}
                  data-testid={`delay-day-${name}-${day.date}`}
                >
                  <time dateTime={day.date}>
                    {formatDate(day.date, locale)}
                  </time>
                  <dl>
                    {day.income > 0n && (
                      <div>
                        <dt>{copy.income}</dt>
                        <dd>{money(day.income, currency, locale)}</dd>
                      </div>
                    )}
                    {day.expenses > 0n && (
                      <div>
                        <dt>{copy.expenses}</dt>
                        <dd>{money(day.expenses, currency, locale)}</dd>
                      </div>
                    )}
                    <div>
                      <dt>{copy.closingBalance}</dt>
                      <dd>{money(day.balance, currency, locale)}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </details>
  )
}

export default function DelaySimulator({
  locale,
  currency,
  sources,
  onAdd,
}: DelaySimulatorProps) {
  const copy = delayCopy(locale)
  const labels = names(locale)
  const availableSources = sources.filter(
    (source) => source.currency === currency,
  )
  const instanceId = `delay-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const nextKey = useRef(1)
  const resultRef = useRef<HTMLElement>(null)
  const [receiptId, setReceiptId] = useState('')
  const [due, setDue] = useState('')
  const [delayMode, setDelayMode] = useState<DelayMode>('15')
  const [delayDate, setDelayDate] = useState('')
  const [opening, setOpening] = useState(() =>
    makeMoneyDraft('', locale, currency, true),
  )
  const [paymentAmount, setPaymentAmount] = useState(() =>
    makeMoneyDraft('', locale, currency),
  )
  const [receipts, setReceipts] = useState<ReceiptDraft[]>([])
  const [expenses, setExpenses] = useState<ExpenseDraft[]>(() => [
    {
      key: 0,
      date: '',
      amount: makeMoneyDraft('', locale, currency),
      status: 'expected',
    },
  ])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<ErrorKey | null>(null)
  const [simulation, setSimulation] = useState<SimulationState | null>(null)

  useEffect(() => {
    if (simulation) {
      resultRef.current?.focus({ preventScroll: true })
      resultRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [simulation])

  const selectedSource = availableSources.find(
    (source) => source.id === receiptId,
  )
  const frequencyLabel = (source: Source) =>
    labels.frequency[frequencies.indexOf(source.frequency)]
  const sourceDetails = (source: Source) =>
    `${source.name}${source.payer ? ` · ${source.payer}` : ''} · ${money(source.amount, currency, locale)} · ${frequencyLabel(source)}`

  function sourceLabel(source: Source) {
    return availableSources.some(
      (other) => other.id !== source.id && other.name === source.name,
    )
      ? sourceDetails(source)
      : source.name
  }

  function updateMoney(value: string, signed = false) {
    return makeMoneyDraft(value, locale, currency, signed)
  }

  function setReceiptSource(id: string) {
    setReceiptId(id)
    const source = availableSources.find((item) => item.id === id)
    setPaymentAmount(
      source
        ? draftFromAmount(source.amount, locale, currency)
        : makeMoneyDraft('', locale, currency),
    )
    setErrors({})
    setFormError(null)
    setSimulation(null)
  }

  function addReceipt() {
    setReceipts((current) => [
      ...current,
      {
        key: nextKey.current++,
        sourceId: '',
        date: '',
        amount: makeMoneyDraft('', locale, currency),
        status: 'expected',
      },
    ])
    setErrors({})
    setSimulation(null)
  }

  function addExpense() {
    setExpenses((current) => [
      ...current,
      {
        key: nextKey.current++,
        date: '',
        amount: makeMoneyDraft('', locale, currency),
        status: 'expected',
      },
    ])
    setErrors({})
    setSimulation(null)
  }

  function setExtraReceipt(key: number, update: Partial<ReceiptDraft>) {
    setReceipts((current) =>
      current.map((item) => (item.key === key ? { ...item, ...update } : item)),
    )
  }

  function setExpense(key: number, update: Partial<ExpenseDraft>) {
    setExpenses((current) =>
      current.map((item) => (item.key === key ? { ...item, ...update } : item)),
    )
  }

  function clearSimulation() {
    setSimulation(null)
    setFormError(null)
    setErrors({})
  }

  function runSimulation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)
    const nextErrors: FieldErrors = {}
    const paymentValue = parsedAmount(paymentAmount, currency)
    const openingValue = parsedAmount(opening, currency, true)

    if (!selectedSource) nextErrors.receiptId = 'errorSource'
    if (!freshDateCheck(due)) nextErrors.due = 'errorDue'
    if (
      delayMode === 'custom' &&
      (!freshDateCheck(delayDate) || delayDate <= due)
    )
      nextErrors.delayDate = 'errorDelayDate'
    if (openingValue === null) nextErrors.opening = 'errorOpening'
    if (paymentValue === null || paymentValue <= 0n)
      nextErrors.paymentAmount = 'errorPaymentAmount'

    expenses.forEach((item, index) => {
      const dateName = `expense-date-${index}`
      const amountName = `expense-amount-${index}`
      if (!freshDateCheck(item.date)) nextErrors[dateName] = 'errorExpenseDate'
      const amount = parsedAmount(item.amount, currency)
      if (amount === null || amount <= 0n)
        nextErrors[amountName] = 'errorExpenseAmount'
    })

    receipts.forEach((item, index) => {
      const sourceName = `receipt-source-${index}`
      const dateName = `receipt-date-${index}`
      const amountName = `receipt-amount-${index}`
      if (!availableSources.some((source) => source.id === item.sourceId))
        nextErrors[sourceName] = 'errorReceiptSource'
      if (!freshDateCheck(item.date)) nextErrors[dateName] = 'errorReceiptDate'
      const amount = parsedAmount(item.amount, currency)
      if (amount === null || amount <= 0n)
        nextErrors[amountName] = 'errorReceiptAmount'
    })

    if (
      Object.keys(nextErrors).length > 0 ||
      !selectedSource ||
      openingValue === null ||
      paymentValue === null
    ) {
      setErrors(nextErrors)
      const form = event.currentTarget
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      setSimulation(null)
      return
    }

    const targetId = 'delay-primary'
    const entries: CashEntry[] = [
      {
        id: targetId,
        kind: 'receipt',
        status: 'expected',
        date: due,
        amount: paymentValue,
        currency,
      },
      ...receipts.map((item) => ({
        id: `delay-receipt-${item.key}`,
        kind: 'receipt' as const,
        status: item.status,
        date: item.date,
        amount: parsedAmount(item.amount, currency)!,
        currency,
      })),
      ...expenses.map((item) => ({
        id: `delay-expense-${item.key}`,
        kind: 'expense' as const,
        status: item.status,
        date: item.date,
        amount: parsedAmount(item.amount, currency)!,
        currency,
      })),
    ]
    const delay =
      delayMode === 'custom' ? delayDate : (Number(delayMode) as 15 | 30 | 60)
    try {
      const value = simulateDelay({
        currency,
        opening: openingValue,
        entries,
        receiptId: targetId,
        delay,
      })
      setSimulation({ value, opening: openingValue })
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      setFormError('errorDelayDate')
      setSimulation(null)
    }
  }

  if (availableSources.length === 0) {
    return (
      <div className="delay-empty">
        <span className="delay-emptyIcon" aria-hidden="true">
          <WarningCircle size={19} />
        </span>
        <div>
          <strong>{copy.emptyTitle}</strong>
          <p>{copy.emptyBody}</p>
        </div>
        <button type="button" className="delay-addSource" onClick={onAdd}>
          <Plus size={16} aria-hidden="true" />
          {copy.addSource}
        </button>
      </div>
    )
  }

  const formErrorList = Object.values(errors)
  const variants = simulation
    ? [
        {
          key: 'expected' as const,
          title: copy.expectedOnTime,
          date: simulation.value.due,
          result: simulation.value.expected,
        },
        {
          key: 'late' as const,
          title: copy.delayed,
          date: simulation.value.delayed,
          result: simulation.value.late,
        },
        {
          key: 'recorded' as const,
          title: copy.recordedOnly,
          date: null,
          result: simulation.value.recorded,
        },
      ]
    : []

  return (
    <div className="delay-root">
      <p className="delay-intro">{copy.intro}</p>
      <form
        className="delay-form"
        noValidate
        onChange={clearSimulation}
        onSubmit={runSimulation}
      >
        <section className="delay-primary" aria-label={copy.paymentToTest}>
          <div className="delay-primaryHeader">
            <h3>{copy.paymentToTest}</h3>
          </div>
          <div className="delay-primaryGrid">
            <Field
              title={copy.chooseSource}
              hint={selectedSource ? sourceDetails(selectedSource) : undefined}
            >
              <select
                aria-invalid={Boolean(errors.receiptId)}
                aria-describedby={
                  errors.receiptId
                    ? errorId('receiptId', instanceId)
                    : undefined
                }
                name="receiptId"
                value={receiptId}
                required
                onChange={(event) =>
                  setReceiptSource(event.currentTarget.value)
                }
              >
                <option value="">{copy.chooseSource}</option>
                {availableSources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {sourceLabel(source)}
                  </option>
                ))}
              </select>
              {errors.receiptId && (
                <small
                  id={errorId('receiptId', instanceId)}
                  className="delay-fieldError"
                >
                  {copy[errors.receiptId]}
                </small>
              )}
            </Field>
            <Field title={copy.paymentAmount} hint={copy.paymentAmountHint}>
              <input
                aria-invalid={Boolean(errors.paymentAmount)}
                aria-describedby={
                  errors.paymentAmount
                    ? errorId('paymentAmount', instanceId)
                    : `${instanceId}-payment-currency`
                }
                data-testid="delay-primary-amount"
                inputMode="decimal"
                name="paymentAmount"
                required
                type="text"
                value={displayedAmount(paymentAmount, locale, currency)}
                onChange={(event) =>
                  setPaymentAmount(updateMoney(event.currentTarget.value))
                }
              />
              {!errors.paymentAmount && (
                <small
                  id={`${instanceId}-payment-currency`}
                  className="delay-currencyHint"
                >
                  {currency}
                </small>
              )}
              {errors.paymentAmount && (
                <small
                  id={errorId('paymentAmount', instanceId)}
                  className="delay-fieldError"
                >
                  {copy[errors.paymentAmount]}
                </small>
              )}
            </Field>
            <Field title={copy.expectedDate}>
              <input
                aria-invalid={Boolean(errors.due)}
                aria-describedby={
                  errors.due ? errorId('due', instanceId) : undefined
                }
                name="due"
                type="date"
                value={due}
                required
                onChange={(event) => setDue(event.currentTarget.value)}
              />
              {errors.due && (
                <small
                  id={errorId('due', instanceId)}
                  className="delay-fieldError"
                >
                  {copy[errors.due]}
                </small>
              )}
            </Field>
            <Field title={copy.delayChoice}>
              <select
                name="delay"
                value={delayMode}
                onChange={(event) =>
                  setDelayMode(event.currentTarget.value as DelayMode)
                }
              >
                <option value="15">{copy.delay15}</option>
                <option value="30">{copy.delay30}</option>
                <option value="60">{copy.delay60}</option>
                <option value="custom">{copy.customDelay}</option>
              </select>
            </Field>
            {delayMode === 'custom' && (
              <Field title={copy.delayDate}>
                <input
                  aria-invalid={Boolean(errors.delayDate)}
                  aria-describedby={
                    errors.delayDate
                      ? errorId('delayDate', instanceId)
                      : undefined
                  }
                  name="delayDate"
                  type="date"
                  min={due || undefined}
                  value={delayDate}
                  required
                  onChange={(event) => setDelayDate(event.currentTarget.value)}
                />
                {errors.delayDate && (
                  <small
                    id={errorId('delayDate', instanceId)}
                    className="delay-fieldError"
                  >
                    {copy[errors.delayDate]}
                  </small>
                )}
              </Field>
            )}
            <Field title={copy.openingBalance} hint={copy.openingHint}>
              <input
                aria-invalid={Boolean(errors.opening)}
                aria-describedby={
                  errors.opening
                    ? errorId('opening', instanceId)
                    : `${instanceId}-opening-currency`
                }
                inputMode="decimal"
                name="opening"
                required
                type="text"
                value={displayedAmount(opening, locale, currency)}
                onChange={(event) =>
                  setOpening(updateMoney(event.currentTarget.value, true))
                }
              />
              {!errors.opening && (
                <small
                  id={`${instanceId}-opening-currency`}
                  className="delay-currencyHint"
                >
                  {currency}
                </small>
              )}
              {errors.opening && (
                <small
                  id={errorId('opening', instanceId)}
                  className="delay-fieldError"
                >
                  {copy[errors.opening]}
                </small>
              )}
            </Field>
          </div>
        </section>

        <section
          className="delay-movementSection"
          aria-labelledby={`${instanceId}-expenses-title`}
        >
          <div className="delay-sectionHeader">
            <div>
              <h3 id={`${instanceId}-expenses-title`}>
                {copy.essentialExpenses}
              </h3>
              <p>{copy.expenseHint}</p>
            </div>
            <button
              type="button"
              className="delay-addButton"
              data-testid="delay-add-expense"
              onClick={addExpense}
            >
              <Plus size={16} aria-hidden="true" /> {copy.addExpense}
            </button>
          </div>
          <div className="delay-entryList">
            {expenses.map((item, index) => {
              const dateName = `expense-date-${index}`
              const amountName = `expense-amount-${index}`
              const statusName = `expense-status-${index}`
              return (
                <div
                  className="delay-entry delay-entryExpense"
                  data-testid={`delay-expense-${index}`}
                  key={item.key}
                >
                  <Field title={copy.expenseDate}>
                    <input
                      aria-invalid={Boolean(errors[dateName])}
                      aria-describedby={
                        errors[dateName]
                          ? errorId(dateName, instanceId)
                          : undefined
                      }
                      name={dateName}
                      type="date"
                      value={item.date}
                      required
                      onChange={(event) =>
                        setExpense(item.key, {
                          date: event.currentTarget.value,
                        })
                      }
                    />
                    {errors[dateName] && (
                      <small
                        id={errorId(dateName, instanceId)}
                        className="delay-fieldError"
                      >
                        {copy[errors[dateName]]}
                      </small>
                    )}
                  </Field>
                  <Field title={copy.expenseAmount}>
                    <input
                      aria-invalid={Boolean(errors[amountName])}
                      aria-describedby={
                        errors[amountName]
                          ? errorId(amountName, instanceId)
                          : `${instanceId}-expense-currency-${index}`
                      }
                      inputMode="decimal"
                      name={amountName}
                      type="text"
                      value={displayedAmount(item.amount, locale, currency)}
                      required
                      onChange={(event) =>
                        setExpense(item.key, {
                          amount: updateMoney(event.currentTarget.value),
                        })
                      }
                    />
                    {!errors[amountName] && (
                      <small
                        id={`${instanceId}-expense-currency-${index}`}
                        className="delay-currencyHint"
                      >
                        {currency}
                      </small>
                    )}
                    {errors[amountName] && (
                      <small
                        id={errorId(amountName, instanceId)}
                        className="delay-fieldError"
                      >
                        {copy[errors[amountName]]}
                      </small>
                    )}
                  </Field>
                  <Field title={copy.expenseStatus}>
                    <select
                      name={statusName}
                      value={item.status}
                      onChange={(event) =>
                        setExpense(item.key, {
                          status: event.currentTarget
                            .value as CashEntry['status'],
                        })
                      }
                    >
                      <option value="expected">{copy.expected}</option>
                      <option value="recorded">{copy.recorded}</option>
                    </select>
                  </Field>
                  {expenses.length > 1 && (
                    <button
                      type="button"
                      className="delay-removeButton"
                      data-testid={`delay-remove-expense-${index}`}
                      aria-label={`${copy.removeExpense} ${index + 1}`}
                      onClick={() => {
                        setExpenses((current) =>
                          current.filter((expense) => expense.key !== item.key),
                        )
                        setErrors({})
                        setSimulation(null)
                      }}
                    >
                      <Trash size={17} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <section
          className="delay-movementSection"
          aria-labelledby={`${instanceId}-receipts-title`}
        >
          <div className="delay-sectionHeader">
            <div>
              <h3 id={`${instanceId}-receipts-title`}>{copy.otherPayments}</h3>
            </div>
            <button
              type="button"
              className="delay-addButton"
              data-testid="delay-add-receipt"
              onClick={addReceipt}
            >
              <Plus size={16} aria-hidden="true" /> {copy.addPayment}
            </button>
          </div>
          <div className="delay-entryList">
            {receipts.map((item, index) => {
              const sourceName = `receipt-source-${index}`
              const dateName = `receipt-date-${index}`
              const amountName = `receipt-amount-${index}`
              const statusName = `receipt-status-${index}`
              return (
                <div
                  className="delay-entry delay-entryReceipt"
                  data-testid={`delay-receipt-${index}`}
                  key={item.key}
                >
                  <Field title={copy.paymentSource}>
                    <select
                      aria-invalid={Boolean(errors[sourceName])}
                      aria-describedby={
                        errors[sourceName]
                          ? errorId(sourceName, instanceId)
                          : undefined
                      }
                      name={sourceName}
                      value={item.sourceId}
                      required
                      onChange={(event) => {
                        const sourceId = event.currentTarget.value
                        const source = availableSources.find(
                          (candidate) => candidate.id === sourceId,
                        )
                        setExtraReceipt(item.key, {
                          sourceId,
                          amount: source
                            ? draftFromAmount(source.amount, locale, currency)
                            : makeMoneyDraft('', locale, currency),
                        })
                      }}
                    >
                      <option value="">{copy.chooseSource}</option>
                      {availableSources.map((source) => (
                        <option key={source.id} value={source.id}>
                          {sourceLabel(source)}
                        </option>
                      ))}
                    </select>
                    {errors[sourceName] && (
                      <small
                        id={errorId(sourceName, instanceId)}
                        className="delay-fieldError"
                      >
                        {copy[errors[sourceName]]}
                      </small>
                    )}
                  </Field>
                  <Field title={copy.paymentDate}>
                    <input
                      aria-invalid={Boolean(errors[dateName])}
                      aria-describedby={
                        errors[dateName]
                          ? errorId(dateName, instanceId)
                          : undefined
                      }
                      name={dateName}
                      type="date"
                      value={item.date}
                      required
                      onChange={(event) =>
                        setExtraReceipt(item.key, {
                          date: event.currentTarget.value,
                        })
                      }
                    />
                    {errors[dateName] && (
                      <small
                        id={errorId(dateName, instanceId)}
                        className="delay-fieldError"
                      >
                        {copy[errors[dateName]]}
                      </small>
                    )}
                  </Field>
                  <Field title={copy.paymentAmount}>
                    <input
                      aria-invalid={Boolean(errors[amountName])}
                      aria-describedby={
                        errors[amountName]
                          ? errorId(amountName, instanceId)
                          : `${instanceId}-receipt-currency-${index}`
                      }
                      inputMode="decimal"
                      name={amountName}
                      type="text"
                      value={displayedAmount(item.amount, locale, currency)}
                      required
                      onChange={(event) =>
                        setExtraReceipt(item.key, {
                          amount: updateMoney(event.currentTarget.value),
                        })
                      }
                    />
                    {!errors[amountName] && (
                      <small
                        id={`${instanceId}-receipt-currency-${index}`}
                        className="delay-currencyHint"
                      >
                        {currency}
                      </small>
                    )}
                    {errors[amountName] && (
                      <small
                        id={errorId(amountName, instanceId)}
                        className="delay-fieldError"
                      >
                        {copy[errors[amountName]]}
                      </small>
                    )}
                  </Field>
                  <Field title={copy.paymentStatus}>
                    <select
                      name={statusName}
                      value={item.status}
                      onChange={(event) =>
                        setExtraReceipt(item.key, {
                          status: event.currentTarget
                            .value as CashEntry['status'],
                        })
                      }
                    >
                      <option value="expected">{copy.expected}</option>
                      <option value="recorded">{copy.recorded}</option>
                    </select>
                  </Field>
                  <button
                    type="button"
                    className="delay-removeButton"
                    data-testid={`delay-remove-receipt-${index}`}
                    aria-label={`${copy.removePayment} ${index + 1}`}
                    onClick={() => {
                      setReceipts((current) =>
                        current.filter((receipt) => receipt.key !== item.key),
                      )
                      setErrors({})
                      setSimulation(null)
                    }}
                  >
                    <Trash size={17} aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
        </section>

        {formErrorList.length > 0 && (
          <p className="delay-errorSummary" role="alert">
            {copy[formErrorList[0]]}
          </p>
        )}
        {formError && (
          <p className="delay-errorSummary" role="alert">
            {formError && copy[formError]}
          </p>
        )}
        <div className="delay-submitRow">
          <button
            type="submit"
            className="btn bright"
            data-testid="delay-simulate"
          >
            {copy.simulate}
          </button>
        </div>
      </form>

      {simulation &&
        selectedSource &&
        receipts.every((item) =>
          availableSources.some((s) => s.id === item.sourceId),
        ) && (
          <section
            className="delay-results"
            ref={resultRef}
            tabIndex={-1}
            data-testid="delay-results"
            aria-live="polite"
            aria-labelledby={`${instanceId}-results-title`}
          >
            <div className="delay-resultsHeader">
              <div>
                <span className="delay-overline">{copy.results}</span>
                <h3 id={`${instanceId}-results-title`}>
                  {selectedSource?.name}
                </h3>
              </div>
              <div
                className="delay-opening"
                data-testid="delay-opening-balance"
              >
                <small>{copy.openingBefore}</small>
                <strong>{money(simulation.opening, currency, locale)}</strong>
              </div>
            </div>
            <div className="delay-scenarios">
              {variants.map((variant) => (
                <article
                  className={'delay-scenario delay-' + variant.key}
                  data-testid={`delay-result-${variant.key}`}
                  key={variant.key}
                >
                  <div className="delay-scenarioHeader">
                    <h4>{variant.title}</h4>
                    {variant.date && (
                      <span>
                        {variant.key === 'late'
                          ? copy.delayedDate
                          : copy.dueDate}{' '}
                        · {formatDate(variant.date, locale)}
                      </span>
                    )}
                  </div>
                  <dl className="delay-metrics">
                    <div>
                      <dt>{copy.firstDeficit}</dt>
                      <dd
                        className={
                          variant.result.firstDeficitWeek
                            ? 'is-deficit'
                            : 'is-clear'
                        }
                      >
                        {variant.result.firstDeficitWeek
                          ? formatWeek(variant.result.firstDeficitWeek, locale)
                          : copy.noDeficit}
                      </dd>
                    </div>
                    <div>
                      <dt>{copy.minimum}</dt>
                      <dd>{money(variant.result.minimum, currency, locale)}</dd>
                    </div>
                    <div>
                      <dt>{copy.reserve}</dt>
                      <dd>{money(variant.result.reserve, currency, locale)}</dd>
                    </div>
                    <div>
                      <dt>{copy.closingBalance}</dt>
                      <dd>
                        {money(
                          variant.result.days.at(-1)?.balance ??
                            simulation.opening,
                          currency,
                          locale,
                        )}
                      </dd>
                    </div>
                  </dl>
                  <ScenarioLedger
                    scenario={variant.result}
                    name={variant.key}
                    currency={currency}
                    locale={locale}
                    copy={copy}
                  />
                </article>
              ))}
            </div>
          </section>
        )}
    </div>
  )
}
