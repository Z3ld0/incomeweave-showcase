import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import {
  DownloadSimple,
  Eye,
  EyeSlash,
  FileLock,
  LockKey,
  UploadSimple,
} from '@phosphor-icons/react'
import {
  BackupError,
  decryptBackup,
  encryptBackup,
  type BackupData,
} from './backup'
import { backupCopy } from './backup-copy'
import { copy, names } from './i18n'
import { monthlyCopy } from './monthly-copy'
import { monthName } from './Comparison'
import { Dialog, Field } from './forms'
import { sameMonth } from './snapshot-store'
import type { Locale } from './types'
import './backup.css'

type Props = {
  l: Locale
  mode: 'backup' | 'restore'
  current: BackupData
  close: () => void
  restore: (data: BackupData) => void
}

function Selection({
  l,
  items,
  current,
}: {
  l: Locale
  items: BackupData
  current?: BackupData
}) {
  const m = monthlyCopy(l),
    t = copy(l),
    b = backupCopy(l)
  const restoring = !!current
  const [checked, setChecked] = useState(
    () => new Set(restoring ? items.snapshots?.map((s) => s.id) : []),
  )
  const cuts = items.snapshots ?? []
  const all = checked.size === cuts.length
  const replace = <small className="bk-replace">{b.replace}</small>
  return (
    <div className="bk-selection">
      {items.maps?.map((map) => (
        <label className="bk-row" key={map.currency}>
          <input
            type="checkbox"
            name="maps"
            defaultChecked
            value={map.currency}
          />
          <span>
            {t.map} · {map.currency}
            <small>
              {b.sources} · {map.sources.length}
              {map.sources.some((s) => s.id.startsWith('demo-'))
                ? ' · ' + t.demo
                : ''}
            </small>
            {current?.maps?.some((s) => s.currency === map.currency) && replace}
          </span>
        </label>
      ))}
      {items.plan && (
        <label className="bk-row">
          <input type="checkbox" name="plan" defaultChecked />
          <span>
            {t.plan} · {items.plan.currency}
            <small>{names(l).categories[items.plan.idea.kind]}</small>
            {current?.plan && replace}
          </span>
        </label>
      )}
      {cuts.length > 0 && (
        <fieldset className="bk-cuts">
          <legend>
            {m.title} · {checked.size}/{cuts.length}
          </legend>
          <button
            type="button"
            className="text-btn"
            onClick={() =>
              setChecked(new Set(all ? [] : cuts.map((s) => s.id)))
            }
          >
            {all ? b.deselect : b.selectAll}
          </button>
          <div>
            {cuts.map((s) => (
              <label className="bk-row" key={s.id}>
                <input
                  type="checkbox"
                  name="snapshots"
                  value={s.id}
                  checked={checked.has(s.id)}
                  onChange={(e) => {
                    const next = new Set(checked)
                    if (e.target.checked) next.add(s.id)
                    else next.delete(s.id)
                    setChecked(next)
                  }}
                />
                <span>
                  {monthName(s.month, l)} · {s.currency}
                  <small>
                    {m[s.kind]}
                    {s.sample ? ' · ' + t.demo : ''}
                  </small>
                  {current?.snapshots?.some((item) => sameMonth(item, s)) &&
                    replace}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  )
}

function selection(items: BackupData, fields: FormData): BackupData {
  const maps = items.maps?.filter((map) =>
    fields.getAll('maps').includes(map.currency),
  )
  const ids = new Set(fields.getAll('snapshots'))
  const snapshots = items.snapshots?.filter((item) => ids.has(item.id))
  return {
    ...(maps?.length ? { maps } : {}),
    ...(fields.has('plan') && items.plan ? { plan: items.plan } : {}),
    ...(snapshots?.length ? { snapshots } : {}),
  }
}

export default function BackupDialog({
  l,
  mode,
  current,
  close,
  restore,
}: Props) {
  const b = backupCopy(l),
    t = copy(l)
  const create = mode === 'backup'
  const [revealed, reveal] = useState(false)
  const [pending, busy] = useState(false)
  const [error, fail] = useState('')
  const [file, setFile] = useState<File>()
  const [preview, review] = useState<BackupData>()
  const [complete, done] = useState(false)
  const active = useRef(true)
  const url = useRef<string | null>(null)
  const heading = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      if (url.current) URL.revokeObjectURL(url.current)
    }
  }, [])
  useLayoutEffect(() => {
    if (complete || preview) {
      heading.current?.focus({ preventScroll: true })
      heading.current?.closest('dialog')?.scrollTo(0, 0)
    }
  }, [preview, complete])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    fail('')
    const fields = new FormData(e.currentTarget)
    const data = selection(preview ?? current, fields)
    if ((create || preview) && !Object.keys(data).length) return fail(b.absent)
    if (preview) {
      restore(data)
      return
    }
    if (!create && !file) return fail(b.fileRequired)
    const password = String(fields.get('password') ?? '')
    if (!password.trim()) return fail(b.emptyPassword)
    if (create && password !== fields.get('verify')) return fail(b.mismatch)
    busy(true)
    try {
      if (create) {
        const encrypted = await encryptBackup(data, password)
        if (!active.current) return
        const blob = new Blob([encrypted], { type: 'application/octet-stream' })
        const link = document.createElement('a')
        url.current = URL.createObjectURL(blob)
        link.href = url.current
        link.download = 'IncomeWeave.incomeweave'
        document.body.append(link)
        link.click()
        link.remove()
        done(true)
      } else if (file) {
        const parsed = await decryptBackup(await file.text(), password)
        if (active.current) review(parsed)
      }
    } catch (error) {
      if (!active.current) return
      if (error instanceof BackupError && error.code === 'unavailable')
        fail(b.unavailable)
      else if (create) fail(b.failed)
      else if (error instanceof BackupError && error.code === 'password')
        fail(b.wrong)
      else if (error instanceof BackupError && error.code === 'app') fail(b.app)
      else if (error instanceof BackupError && error.code === 'version')
        fail(b.version)
      else fail(b.invalid)
    } finally {
      if (active.current) busy(false)
    }
  }
  return (
    <Dialog
      title={preview ? b.preview : create ? b.create : b.restore}
      close={close}
      t={t}
    >
      {complete ? (
        <div className="bk-done">
          <p ref={heading} tabIndex={-1} role="status">
            {b.saved}
          </p>
          <button type="button" className="btn bright" onClick={close}>
            {t.close}
          </button>
        </div>
      ) : (
        <form
          className="bk-form"
          key={preview ? 'review' : 'entry'}
          autoComplete="off"
          noValidate
          onSubmit={submit}
          onChange={() => fail('')}
        >
          <p ref={heading} tabIndex={-1} className="bk-info">
            {preview ? b.details : create ? b.protect : b.inspect}
          </p>
          <fieldset disabled={pending} className="bk-fields">
            {(preview || create) && (
              <Selection
                l={l}
                items={preview ?? current}
                current={preview ? current : undefined}
              />
            )}
            {!preview && (
              <>
                {!create && (
                  <label className="bk-upload">
                    <FileLock size={22} />
                    <span>
                      {b.file}
                      <small>{file?.name || b.choose}</small>
                    </span>
                    <input
                      type="file"
                      name="backupFile"
                      aria-label={b.file}
                      onChange={(e) => setFile(e.target.files?.[0])}
                    />
                  </label>
                )}
                <Field title={b.password} hint={create ? b.hint : undefined}>
                  <input
                    type={revealed ? 'text' : 'password'}
                    name="password"
                    autoComplete={create ? 'new-password' : 'off'}
                    spellCheck={false}
                    autoCapitalize="none"
                    autoCorrect="off"
                  />
                </Field>
                {create && (
                  <Field title={b.repeat}>
                    <input
                      type={revealed ? 'text' : 'password'}
                      name="verify"
                      autoComplete="new-password"
                      spellCheck={false}
                      autoCapitalize="none"
                      autoCorrect="off"
                    />
                  </Field>
                )}
                <button
                  className="text-btn bk-reveal"
                  type="button"
                  onClick={() => reveal(!revealed)}
                >
                  {revealed ? <EyeSlash /> : <Eye />}
                  {revealed ? b.hide : b.reveal}
                </button>
              </>
            )}
          </fieldset>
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
              {preview ? (
                <UploadSimple />
              ) : create ? (
                <DownloadSimple />
              ) : (
                <LockKey />
              )}
              <span aria-live="polite">
                {pending
                  ? create
                    ? b.encrypting
                    : b.reading
                  : preview
                    ? b.confirm
                    : create
                      ? b.download
                      : b.open}
              </span>
            </button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
