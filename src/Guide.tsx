import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  Flask,
  Lightbulb,
} from '@phosphor-icons/react'
import { summarize } from './engine'
import { digits, money, percent } from './money'
import { guideCopy } from './guide-copy'
import MapView from './MapView'
import type { Locale, Source } from './types'
import './guide.css'

// This component receives neither a real scenario nor a callback that can change one.
function sample(currency: string, l: Locale, cut: boolean) {
  const unit = 10n ** BigInt(digits(currency))
  const t = guideCopy(l)
  const salary: Source = {
    id: 'guide-salary',
    name: t.salary,
    kind: 0,
    amount: 30000n * unit,
    payer: 'Orbe',
    currency,
    frequency: 'monthly',
    enabled: !cut,
    hours: 35,
    stability: 'high',
  }
  const side: Source = {
    ...salary,
    id: 'guide-side',
    name: t.side,
    kind: 3,
    amount: 10000n * unit,
    payer: 'Forma',
    enabled: true,
    hours: 6,
    stability: 'medium',
  }
  return summarize([salary, side], currency, 20000n * unit)
}
const unavailable = () => undefined
type Props = { locale: Locale; currency: string; exit: (use?: boolean) => void }
export function Guide({ locale, currency, exit }: Props) {
  const [step, setStep] = useState(1)
  const [cut, setCut] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const t = guideCopy(locale)
  const s = sample(currency, locale, cut)
  const amount = (v: bigint) => money(v, currency, locale)
  const coverage = percent(s.coverage ?? 0, locale)
  const remaining = amount(s.current)
  const gap = amount(s.gap ?? 0n)
  const title = [t.firstTitle, cut ? t.remaining : t.secondTitle, t.lastTitle][
    step - 1
  ]
  const message = [
    t.firstBody,
    cut ? t.result(remaining, coverage, gap) : t.secondBody,
    t.lastBody,
  ][step - 1]
  const restart = () => {
    setCut(false)
    setStep(1)
    heading.current?.focus()
  }
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (
        e.key === 'Escape' &&
        !e.defaultPrevented &&
        !document.querySelector('dialog[open]')
      )
        exit()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [exit])
  return (
    <main
      className="wrap guide"
      data-step={step}
      data-cut={cut}
      aria-label={t.label}
    >
      <div className="guide-context">
        <span className="guide-sample">
          <Flask weight="duotone" />
          {t.sample} · {currency}
        </span>
        <span className="guide-count">
          {t.step} {step} / 3{' '}
          <span className="guide-progress" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <i key={i} className={step >= i ? 'done' : ''} />
            ))}
          </span>
        </span>
      </div>
      <div className="guide-copy">
        <h1 tabIndex={-1} ref={heading}>
          {title}
        </h1>
        <p>{message}</p>
      </div>
      <div className="guide-demo">
        <MapView
          locale={locale}
          summary={s}
          onToggle={() => {
            if (step === 2) setCut((v) => !v)
          }}
          guide={{
            interactive: step === 2,
            toggleLabel: cut ? t.resetSource : t.disableSource,
          }}
          onEdit={unavailable}
          onExpenses={unavailable}
          onReset={unavailable}
          onAdd={unavailable}
        />
        <div className="guide-metrics">
          <div>
            <span>{t.expenses}</span>
            <strong>{amount(s.essentials!)}</strong>
          </div>
          <div className="guide-coverage">
            <span>{t.coverage}</span>
            <strong>
              {cut && (
                <>
                  <del>{percent(s.baselineCoverage!, locale)}</del>
                  <ArrowRight aria-hidden="true" />
                </>
              )}
              <span key={coverage}>{coverage}</span>
            </strong>
          </div>
          <div>
            <span>{cut ? t.gap : t.original}</span>
            <strong>{cut ? gap : amount(s.total)}</strong>
          </div>
        </div>
      </div>
      <div className="sr" role="status">
        {cut
          ? t.result(remaining, coverage, gap)
          : t.remaining + ' ' + remaining + ' · ' + t.coverage + ' ' + coverage}
      </div>
      {step === 3 && (
        <div className="guide-lesson">
          <Lightbulb size={24} weight="duotone" />
          <div>
            <p>{t.assumption}</p>
            <p>{t.nextAction}</p>
          </div>
        </div>
      )}
      <div className="guide-controls">
        <div>
          {step !== 1 && (
            <button
              className="btn guide-back"
              onClick={() => (step === 2 ? restart() : setStep(2))}
            >
              <ArrowLeft />
              {t.back}
            </button>
          )}
          {step === 3 ? (
            <button className="btn bright guide-use" onClick={() => exit(true)}>
              {t.use}
              <ArrowRight />
            </button>
          ) : (
            <button
              className="btn bright guide-next"
              disabled={step === 2 && !cut}
              onClick={() => setStep(step + 1)}
            >
              {step === 1 ? t.firstNext : t.secondNext}
              <ArrowRight />
            </button>
          )}
        </div>
        <div>
          <button className="text-btn guide-restart" onClick={restart}>
            <ArrowCounterClockwise />
            {t.restart}
          </button>
          {step < 3 && (
            <button className="text-btn guide-skip" onClick={() => exit()}>
              {t.skip}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
