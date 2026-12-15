import { createRoot } from 'react-dom/client'
import { useEffect, useState, useRef, useLayoutEffect } from 'react'
import {
  ArrowClockwise,
  ArrowDown,
  ClockCountdown,
  FileLock,
  UploadSimple,
  CalendarCheck,
  ArrowLeft,
  ArrowsSplit,
  CaretDown,
  Check,
  CloudCheck,
  Compass,
  DownloadSimple,
  FileCode,
  FileText,
  Flask,
  Globe,
  Path,
  Plus,
  Question,
  ShieldCheck,
  Trash,
  X,
} from '@phosphor-icons/react'
import '@fontsource-variable/dm-sans'
import './app.css'
import { Guide } from './Guide'
import { guideCopy } from './guide-copy'
import MapView from './MapView'
import Monthly, { useSnapshots } from './Monthly'
import DelaySimulator from './DelaySimulator'
import BackupDialog from './BackupDialog'
import { backupCopy } from './backup-copy'
import type { BackupData } from './backup'
import ReviewDialog from './ReviewDialog'
import { monthlyCopy } from './monthly-copy'
import { Explore, Roadmap } from './Explore'
import { browserLocale, choose, copy } from './i18n'
import { summarize, convert } from './engine'
import { localeStored, prefer } from './preferences'
import {
  empty,
  example,
  converted,
  convertIdea,
  hasData,
  localizedSources,
  type Plan,
  type Scenario,
} from './model'
import { inputAmount, money, parseMoney } from './money'
import {
  CurrencyChange,
  CurrencyList,
  Dialog,
  Editor,
  Field,
  SourceEditor,
  exampleValue,
  textField,
} from './forms'
import { download, report } from './report'
import { registerPwa, setManifest, applyUpdate } from './pwa'
import { locales, type Locale, type Source } from './types'

type Modal =
  | 'add'
  | 'edit'
  | 'expenses'
  | 'currency'
  | 'change'
  | 'export'
  | 'backup'
  | 'restore'
  | 'help'
  | 'clear'
  | 'install'
  | 'sample'
  | 'review'
  | null
type PromptEvent = Event & { prompt: () => Promise<void> }
const firstLocale =
  localeStored() ?? browserLocale(navigator.languages ?? [navigator.language])
const firstCode = firstLocale === 'es-MX' ? 'MXN' : 'CAD'
const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
const sections = [ArrowsSplit, Compass, Path]
let savedPrompt: PromptEvent | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  savedPrompt = e as PromptEvent
})
window.addEventListener('appinstalled', () => {
  savedPrompt = null
})

function DelayPanel({
  l,
  map,
  active,
  add,
}: {
  l: Locale
  map: Scenario
  active: boolean
  add: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [started, setStarted] = useState(false)
  const b = backupCopy(l)
  const id = 'delay-' + map.currency
  return (
    <section
      className="iw-delay"
      hidden={!active}
      id={id}
      aria-labelledby={id + '-title'}
    >
      <h2 id={id + '-title'}>
        <button
          type="button"
          className="iw-delay-open"
          aria-controls={id + '-body'}
          aria-expanded={expanded}
          onClick={() => {
            setStarted(true)
            setExpanded(!expanded)
          }}
        >
          <ClockCountdown size={24} aria-hidden="true" />
          <span>
            {b.delay}
            <small>{b.delayIntro}</small>
          </span>
          <CaretDown size={19} aria-hidden="true" />
        </button>
      </h2>
      <div className="iw-delay-body" id={id + '-body'} hidden={!expanded}>
        {started && (
          <DelaySimulator
            locale={l}
            currency={map.currency}
            sources={localizedSources(map, l)}
            onAdd={add}
          />
        )}
      </div>
    </section>
  )
}

function App() {
  const [l, setLanguage] = useState<Locale>(firstLocale)
  const [code, setCode] = useState(firstCode)
  const [maps, setMaps] = useState<Record<string, Scenario>>(() => ({
    [code]: example(code),
  }))
  const [page, setPage] = useState(0)
  const [guiding, setGuiding] = useState(false)
  const [pristine, setPristine] = useState(true)
  const previous = useRef<{
    element: HTMLElement | null
    scroll: number
  } | null>(null)
  const guide = guideCopy(l)
  const [modal, setModal] = useState<Modal>(null)
  const [source, setSource] = useState<Source>()
  const [to, setTo] = useState('')
  const [plan, setPlan] = useState<Plan | null>(null)
  const snapshots = useSnapshots()
  const [restored, setRestored] = useState(false)
  const [revisions, setRevisions] = useState<Record<string, number>>({})
  const [status, setStatus] = useState<
    'offlineWait' | 'onlineOnly' | 'offline'
  >('offlineWait')
  const [update, setUpdate] = useState<
    'hidden' | 'visible' | 'later' | 'error'
  >('hidden')
  const s = maps[code]
  const all = Object.values(maps)
  const demo = all.some((m) => m.sources.some((a) => a.id.startsWith('demo-')))
  const data = all.some(hasData) || !!plan
  const t = copy(l)
  const b = backupCopy(l)
  const summary = summarize(localizedSources(s, l), code, s.essentials)
  const tabs = [t.map, t.explore, t.plan]
  const heading = guiding ? guide.label : [t.subtitle, t.ideas, t.plan][page]
  function launchGuide() {
    const opener =
      modal === 'help'
        ? document.querySelector<HTMLElement>('.help')
        : document.activeElement
    previous.current = {
      element: opener instanceof HTMLElement ? opener : null,
      scroll: window.scrollY,
    }
    setModal(null)
    setGuiding(true)
  }
  function leaveGuide(use = false) {
    if (use && pristine) {
      resetDelay([code])
      setMaps({ [code]: empty(code) })
      setPristine(false)
    }
    setGuiding(false)
  }
  useLayoutEffect(() => {
    if (!guiding && previous.current) {
      previous.current.element?.focus({ preventScroll: true })
      window.scrollTo(0, previous.current.scroll)
      previous.current = null
    }
  }, [guiding])
  const close = () => setModal(null)
  function view(i: number) {
    setPage(i)
    window.scrollTo(0, 0)
  }
  function change(next: Scenario) {
    setPristine(false)
    setMaps({ ...maps, [next.currency]: next })
  }
  function switchTo(c: string) {
    if (!maps[c]) change(empty(c))
    setCode(c)
    close()
  }
  function clearData() {
    resetDelay([code])
    setRestored(false)
    setPristine(false)
    setMaps({ [code]: empty(code) })
    setSource(undefined)
    setPlan(null)
    view(0)
    close()
  }
  function openSource(a?: Source) {
    setSource(a)
    setModal(a ? 'edit' : 'add')
  }
  function save(a: Source) {
    const m = maps[a.currency] ?? empty(a.currency)
    if (source) {
      const raw = m.sources.find((item) => item.id === a.id)
      if (raw && !raw.name && a.name === source.name) a = { ...a, name: '' }
    }
    change({
      ...m,
      sources: source
        ? m.sources.map((item) => (item.id === a.id ? a : item))
        : [...m.sources, a],
    })
    setCode(a.currency)
    setSource(undefined)
    close()
  }
  async function install() {
    if (!savedPrompt) {
      setModal('install')
      return
    }
    const prompt = savedPrompt
    savedPrompt = null
    try {
      await prompt.prompt()
    } catch {
      setModal('install')
    }
  }
  function exportAs(format: 'json' | 'html') {
    download(report(l, all, plan, demo), format)
    close()
  }
  function resetDelay(currencies: string[]) {
    setRevisions((old) => {
      const next = { ...old }
      for (const c of currencies) next[c] = (old[c] ?? 0) + 1
      return next
    })
  }
  function restore(data: BackupData) {
    if (data.snapshots) snapshots.restore(data.snapshots)
    if (data.maps) {
      const next: Record<string, Scenario> = pristine ? {} : { ...maps }
      for (const map of data.maps) next[map.currency] = map
      setMaps(next)
      resetDelay(data.maps.map((map) => map.currency))
      setCode(
        data.maps.some((map) => map.currency === code)
          ? code
          : data.maps[0].currency,
      )
      setSource(undefined)
      setPristine(false)
    }
    if (data.plan) setPlan(data.plan)
    close()
    view(data.plan && !data.maps && !data.snapshots ? 2 : 0)
    setRestored(true)
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('.bk-status')
        ?.focus({ preventScroll: true }),
    )
  }
  useEffect(() => {
    document.documentElement.lang = l
    document.title = 'IncomeWeave · ' + heading
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', 'IncomeWeave · ' + t.subtitle + ' · ' + t.by)
    setManifest(l)
  }, [l, heading, t.subtitle, t.by])
  useEffect(() => {
    function announce() {
      setUpdate('visible')
    }
    window.addEventListener('iw-update', announce)
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      registerPwa()
        .then(() => navigator.serviceWorker.ready)
        .then((registration) => {
          setStatus(
            registration.scope ===
              new URL(import.meta.env.BASE_URL, location.origin).href
              ? 'offline'
              : 'onlineOnly',
          )
        })
        .catch(() => setStatus('onlineOnly'))
    } else setStatus('onlineOnly')
    return () => window.removeEventListener('iw-update', announce)
  }, [])
  const installText = isStandalone() ? (
    <p>{t.installed}</p>
  ) : (
    <>
      <p>{t.ios}</p>
      <p>{t.android}</p>
    </>
  )
  return (
    <>
      <header className="mast">
        <div className="wrap mast-inner">
          <button className="brand" disabled={guiding} onClick={() => view(0)}>
            <img
              src={import.meta.env.BASE_URL + 'mark.svg'}
              width="38"
              height="38"
              alt=""
            />
            IncomeWeave
          </button>
          {!guiding && (
            <nav aria-label="IncomeWeave">
              {tabs.map((name, i) => {
                const Icon = sections[i]
                return (
                  <button
                    key={i}
                    onClick={() => view(i)}
                    aria-current={page === i ? 'page' : undefined}
                  >
                    <Icon size={19} weight={page === i ? 'bold' : 'regular'} />
                    {name}
                  </button>
                )
              })}
            </nav>
          )}
          <div className="tools">
            {!guiding && (
              <button
                className="code-select"
                aria-label={t.currency + ' · ' + code}
                onClick={() => setModal('currency')}
              >
                {code}
                <CaretDown size={13} />
              </button>
            )}
            <label className="language">
              <Globe size={18} />
              <span>{l.slice(0, 2).toUpperCase()}</span>
              <CaretDown size={13} />
              <select
                id="language"
                aria-label={t.lang}
                value={l}
                onChange={(e) => {
                  const next = e.target.value as Locale
                  setLanguage(next)
                  prefer(next)
                }}
              >
                {locales.map((locale, i) => (
                  <option key={locale} value={locale} lang={locale}>
                    {
                      [
                        'English (Canada)',
                        'Español (México)',
                        'Français (Canada)',
                      ][i]
                    }
                  </option>
                ))}
              </select>
            </label>
            {guiding ? (
              <button className="guide-exit" onClick={() => leaveGuide()}>
                <X size={18} />
                {guide.exit}
              </button>
            ) : (
              <button
                className="icon-btn help"
                aria-label={t.help}
                title={t.help}
                onClick={() => setModal('help')}
              >
                <Question size={22} />
              </button>
            )}
          </div>
        </div>
      </header>
      {guiding && <Guide locale={l} currency={code} exit={leaveGuide} />}
      <div hidden={guiding}>
        <main className="wrap">
          <div className="page-top">
            <div className="title-copy">
              <div className="title">
                <h1>{heading}</h1>
                {demo && (
                  <button
                    className="demo-label"
                    onClick={() => setModal('sample')}
                  >
                    <Flask weight="duotone" />
                    {t.demo}
                    <CaretDown size={12} />
                  </button>
                )}
              </div>
              {page === 0 && (
                <p>
                  {choose(
                    l,
                    'Switch off a source to see how your income changes.',
                    'Apaga una fuente para ver cómo cambia tu ingreso.',
                    'Désactivez une source pour voir l’effet sur vos revenus.',
                  )}{' '}
                  <span className="iw-links">
                    <button className="guide-open" onClick={launchGuide}>
                      {guide.open}
                      <ArrowLeft size={15} />
                    </button>
                    <button
                      type="button"
                      className="iw-delay-jump"
                      onClick={() => {
                        const panel = document.getElementById('delay-' + code)
                        const button = panel?.querySelector('button')
                        if (button?.getAttribute('aria-expanded') === 'false')
                          button.click()
                        button?.focus({ preventScroll: true })
                        requestAnimationFrame(() =>
                          panel?.scrollIntoView({ block: 'start' }),
                        )
                      }}
                    >
                      {b.delayLink}
                      <ArrowDown size={15} />
                    </button>
                    <button
                      className="mw-jump"
                      onClick={() => {
                        const panel = document.getElementById('monthly')
                        panel?.focus({ preventScroll: true })
                        panel?.scrollIntoView({ block: 'start' })
                      }}
                    >
                      {monthlyCopy(l).title}
                      <ArrowDown size={15} />
                    </button>
                  </span>
                </p>
              )}
            </div>
            <div className="actions">
              <button className="btn" onClick={() => setModal('export')}>
                <DownloadSimple size={19} />
                {t.export}
              </button>
              {page === 2 && plan && (
                <button
                  className="btn mw-schedule"
                  onClick={() => setModal('review')}
                >
                  <CalendarCheck />
                  {monthlyCopy(l).schedule}
                </button>
              )}
              {page === 0 && (
                <button className="btn bright" onClick={() => openSource()}>
                  <Plus size={19} weight="bold" />
                  {t.add}
                </button>
              )}
            </div>
          </div>
          {restored && (
            <div className="bk-status" tabIndex={-1}>
              <p role="status">{b.restored}</p>
              <button
                className="icon-btn"
                aria-label={t.close}
                onClick={() => setRestored(false)}
              >
                <X />
              </button>
            </div>
          )}
          {page !== 2 && all.length > 1 && (
            <div className="maps" role="group" aria-label={t.currency}>
              {all.map((m) => (
                <button
                  key={m.currency}
                  aria-pressed={code === m.currency}
                  onClick={() => switchTo(m.currency)}
                >
                  {money(
                    summarize(m.sources, m.currency, m.essentials).current,
                    m.currency,
                    l,
                  )}
                </button>
              ))}
            </div>
          )}
          {page === 0 && (
            <>
              <MapView
                locale={l}
                summary={summary}
                onAdd={() => openSource()}
                onEdit={openSource}
                onExpenses={() => setModal('expenses')}
                onToggle={(id) =>
                  change({
                    ...s,
                    sources: s.sources.map((a) =>
                      a.id === id ? { ...a, enabled: !a.enabled } : a,
                    ),
                  })
                }
                onReset={() =>
                  change({
                    ...s,
                    sources: s.sources.map((a) => ({ ...a, enabled: true })),
                  })
                }
              />
              {s.history.length > 0 && (
                <details className="history">
                  <summary>{t.history}</summary>
                  {s.history.map((q, i) => (
                    <p key={i}>
                      1 {q.from} ={' '}
                      {l === 'fr-CA' ? q.rate.replace('.', ',') : q.rate} {q.to}{' '}
                      · {q.date} · {q.origin}
                    </p>
                  ))}
                </details>
              )}
            </>
          )}
          {page === 1 && (
            <Explore
              l={l}
              s={s}
              change={change}
              plan={plan}
              setPlan={setPlan}
              go={() => view(2)}
            />
          )}
          {page === 2 && <Roadmap l={l} p={plan} explore={() => view(1)} />}
          <div hidden={page !== 0}>
            {all.map((map) => (
              <DelayPanel
                key={map.currency + '-' + (revisions[map.currency] ?? 0)}
                l={l}
                map={map}
                active={map.currency === code}
                add={() => openSource()}
              />
            ))}
            <Monthly
              l={l}
              snapshots={snapshots}
              summary={summary}
              history={s.history}
              sample={s.sources.some((a) => a.id.startsWith('demo-'))}
              plan={plan}
              explore={() => view(1)}
              schedule={() => setModal('review')}
            />
          </div>
        </main>
        <footer className="wrap">
          <div className="credit">
            <span className="signature" lang="en-CA">
              Made by{' '}
              <a
                href="https://www.ycojuc.dev/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Yediel Cojuc
              </a>
              {' · Z3ld0 · '}
              {new Date().getFullYear()}
            </span>
            <button className="text-btn" onClick={() => setModal('help')}>
              <ShieldCheck size={18} />
              {t.privacy}
            </button>
          </div>
          <div className="utilities">
            {!demo && (
              <button className="text-btn" onClick={launchGuide}>
                <Flask />
                {guide.replay}
              </button>
            )}
            {data && (
              <button className="text-btn" onClick={() => setModal('clear')}>
                <Trash />
                {t.clear}
              </button>
            )}
            <button
              className="text-btn"
              aria-label={t.install}
              onClick={install}
            >
              <DownloadSimple />
              {t.install}
            </button>
            <button
              className="text-btn bk-footer"
              onClick={() => setModal('export')}
            >
              <FileLock />
              {b.title}
            </button>
            {update === 'later' && (
              <button className="text-btn" onClick={() => setUpdate('visible')}>
                <ArrowClockwise />
                {t.update}
              </button>
            )}
          </div>
        </footer>
      </div>
      {!guiding && (update === 'visible' || update === 'error') && (
        <aside className="update" role="status">
          <div>
            <strong>{t.update}</strong>
            <button
              className="icon-btn"
              aria-label={t.later}
              onClick={() => setUpdate('later')}
            >
              <X />
            </button>
          </div>
          <p>{update === 'error' ? t.retry : t.reloadNote}</p>
          <div>
            <button className="btn" onClick={() => setModal('export')}>
              {t.export}
            </button>
            <button
              className="btn bright"
              onClick={() => applyUpdate().catch(() => setUpdate('error'))}
            >
              <ArrowClockwise />
              {t.reload}
            </button>
          </div>
        </aside>
      )}
      {modal === 'review' && (
        <ReviewDialog locale={l} plan={plan} close={close} />
      )}
      {(modal === 'add' || modal === 'edit') && (
        <SourceEditor
          l={l}
          code={code}
          close={close}
          source={source}
          save={save}
          remove={() => {
            change({
              ...s,
              sources: s.sources.filter((a) => a.id !== source?.id),
            })
            setSource(undefined)
            close()
          }}
        />
      )}
      {modal === 'currency' && (
        <Dialog title={t.currency} t={t} close={close}>
          <CurrencyList
            locale={l}
            current={code}
            select={(c) => {
              if (maps[c] || !hasData(s)) {
                if (!maps[c]) {
                  const rest = { ...maps }
                  delete rest[code]
                  setMaps({ ...rest, [c]: empty(c) })
                  setCode(c)
                  close()
                } else switchTo(c)
              } else {
                setTo(c)
                setModal('change')
              }
            }}
          />
        </Dialog>
      )}
      {modal === 'change' && (
        <CurrencyChange
          l={l}
          from={code}
          to={to}
          close={close}
          start={() => switchTo(to)}
          exchange={(q) => {
            try {
              const next = converted(s, q)
              setPristine(false)
              if (plan?.currency === code)
                setPlan({
                  ...plan,
                  currency: to,
                  idea: convertIdea(plan.idea, q),
                  cap: convert(plan.cap, q),
                })
              const rest = { ...maps }
              delete rest[code]
              setMaps({ ...rest, [to]: next })
              setCode(to)
              close()
              return true
            } catch {
              return false
            }
          }}
        />
      )}
      {modal === 'expenses' && (
        <Editor
          title={t.essentials}
          close={close}
          locale={l}
          onSubmit={(data) => {
            const raw = textField(data, 'expense'),
              value = parseMoney(raw, code, l)
            if (raw && value === null) return t.invalid
            change({ ...s, essentials: value })
            close()
          }}
        >
          <Field title={t.essentials + ' · ' + code} hint={t.optional}>
            <input
              name="expense"
              inputMode="decimal"
              defaultValue={
                s.essentials === null ? '' : inputAmount(s.essentials, code, l)
              }
              placeholder={exampleValue(code, l)}
            />
          </Field>
        </Editor>
      )}
      {modal === 'sample' && (
        <Dialog title={t.demo} close={close} t={t}>
          <p>{t.privateNote}</p>
          <button className="btn bright" onClick={() => setModal('clear')}>
            <ArrowLeft />
            {t.start}
          </button>
        </Dialog>
      )}
      {modal === 'clear' && (
        <Editor
          title={t.clear}
          locale={l}
          close={close}
          label={t.clear}
          onSubmit={clearData}
        >
          <p>{t.clearNote}</p>
        </Editor>
      )}
      {modal === 'export' && (
        <Dialog title={t.export} close={close} t={t}>
          <p>{t.exportNote}</p>
          <div className="stack">
            <button className="btn bright" onClick={() => exportAs('html')}>
              <FileText />
              {t.printable} · HTML
            </button>
            <button className="btn" onClick={() => exportAs('json')}>
              <FileCode />
              {t.data} · JSON
            </button>
          </div>
          <div className="bk-entry">
            <h3>{b.title}</h3>
            <p>{b.reports}</p>
            <div className="bk-choices">
              <button
                className="btn bk-create"
                onClick={() => setModal('backup')}
              >
                <FileLock />
                {b.create}
              </button>
              <button
                className="btn bk-restore"
                onClick={() => setModal('restore')}
              >
                <UploadSimple />
                {b.restore}
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {(modal === 'backup' || modal === 'restore') && (
        <BackupDialog
          l={l}
          mode={modal}
          close={close}
          current={{
            maps: all,
            plan: plan ?? undefined,
            snapshots: snapshots.data,
          }}
          restore={restore}
        />
      )}
      {modal === 'install' && (
        <Dialog title={t.install} close={close} t={t}>
          {installText}
          <div className="status">
            <CloudCheck />
            {t[status]}
          </div>
        </Dialog>
      )}
      {modal === 'help' && (
        <Dialog title={t.how} t={t} close={close}>
          <button className="btn guide-replay" onClick={launchGuide}>
            <Flask />
            {guide.replay}
          </button>
          <p>{t.math}</p>
          <p>{t.math2}</p>
          <h3>{t.privacy}</h3>
          <p>{t.privateNote}</p>
          <h3>{t.install}</h3>
          {installText}
          <div className="status">
            <Check />
            {t[status]}
          </div>
          <p>{t.by}</p>
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
