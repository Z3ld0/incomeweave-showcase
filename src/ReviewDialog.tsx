import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarBlank, DownloadSimple } from '@phosphor-icons/react'
import { createIcs, eventTitle, type CalendarEvent } from './calendar'
import { milestones, type Plan } from './model'
import { choose, copy } from './i18n'
import { monthlyCopy } from './monthly-copy'
import { Dialog, Field } from './forms'
import type { Locale } from './types'
import './review-dialog.css'

type ReviewDialogProps = {
  locale: Locale
  plan: Plan | null
  close: () => void
}

type ReviewErrors = Partial<
  Record<'date' | 'time' | 'minutes' | 'lead' | 'action', string>
>

function dateInputValue(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function initialReviewDate(now = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  next.setDate(Math.min(now.getDate(), lastDay))
  return dateInputValue(next)
}

function localDateTime(date: string, time: string): Date | null {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeParts = /^(\d{2}):(\d{2})$/.exec(time)
  if (!dateParts || !timeParts) return null
  const [, year, month, day] = dateParts
  const [, hour, minute] = timeParts
  const value = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    0,
    0,
  )
  if (
    value.getFullYear() !== Number(year) ||
    value.getMonth() !== Number(month) - 1 ||
    value.getDate() !== Number(day) ||
    value.getHours() !== Number(hour) ||
    value.getMinutes() !== Number(minute)
  )
    return null
  return value
}

function isPositiveInteger(value: string): boolean {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0
}

function timezoneName(locale: Locale): string {
  try {
    return (
      Intl.DateTimeFormat(locale, { timeZoneName: 'long' }).resolvedOptions()
        .timeZone || 'UTC'
    )
  } catch {
    return 'UTC'
  }
}

export default function ReviewDialog({
  locale,
  plan,
  close,
}: ReviewDialogProps) {
  const t = copy(locale)
  const [alarmEnabled, setAlarmEnabled] = useState(false)
  const [selectedAction, setSelectedAction] = useState('')
  const [errors, setErrors] = useState<ReviewErrors>({})
  const [formError, setFormError] = useState('')
  const [downloadMessage, setDownloadMessage] = useState('')
  const downloadUrl = useRef<string | null>(null)
  const dateToday = dateInputValue(new Date())
  const dateInitial = initialReviewDate()
  const timezone = timezoneName(locale)
  const planMilestones = plan ? milestones(locale, plan.idea) : []

  useEffect(
    () => () => {
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current)
    },
    [],
  )

  function localized(en: string, es: string, fr: string) {
    return choose(locale, en, es, fr)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setDownloadMessage('')
    setFormError('')
    const data = new FormData(event.currentTarget)
    const date = String(data.get('date') ?? '')
    const time = String(data.get('time') ?? '')
    const minutes = String(data.get('minutes') ?? '')
    const alarm = data.get('alarm') !== null
    const lead = String(data.get('lead') ?? '')
    const actionValue = String(data.get('action') ?? '')
    const nextErrors: ReviewErrors = {}
    const scheduled = localDateTime(date, time)

    if (!scheduled) {
      nextErrors.date = localized(
        'Choose a valid local date and time.',
        'Elige una fecha y hora local válidas.',
        'Choisissez une date et une heure locales valides.',
      )
      nextErrors.time = nextErrors.date
    } else if (scheduled.getTime() <= Date.now()) {
      nextErrors.date = localized(
        'Choose a future date and time.',
        'Elige una fecha y hora futuras.',
        'Choisissez une date et une heure à venir.',
      )
      nextErrors.time = nextErrors.date
    }
    if (!isPositiveInteger(minutes)) {
      nextErrors.minutes = localized(
        'Enter a duration in whole minutes greater than zero.',
        'Ingresa una duración en minutos enteros mayor que cero.',
        'Entrez une durée en minutes entières supérieure à zéro.',
      )
    }
    if (alarm && !isPositiveInteger(lead)) {
      nextErrors.lead = localized(
        'Enter a positive whole number of minutes before the event.',
        'Ingresa un número entero positivo de minutos antes del evento.',
        'Entrez un nombre entier positif de minutes avant l’événement.',
      )
    }
    if (
      plan &&
      actionValue &&
      (!/^([1-9]|1[0-2])$/.test(actionValue) ||
        Number(actionValue) > planMilestones.length)
    ) {
      nextErrors.action = localized(
        'Choose a milestone from this plan.',
        'Elige un hito de esta ruta.',
        'Choisissez une étape de ce plan.',
      )
    }
    if (Object.keys(nextErrors).length > 0 || !scheduled) {
      setErrors(nextErrors)
      return
    }

    const selectedMilestone =
      plan && actionValue
        ? (planMilestones[Number(actionValue) - 1]?.[0] ?? null)
        : null
    const calendarEvent: CalendarEvent = {
      date,
      time,
      minutes: Number(minutes),
      alarm: alarm ? Number(lead) : null,
      locale,
      action: selectedMilestone,
      uid: crypto.randomUUID(),
    }
    const appUrl = new URL(import.meta.env.BASE_URL, location.origin).href
    let contents: string
    try {
      contents = createIcs(calendarEvent, appUrl)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      setFormError(
        localized(
          'The calendar file cannot represent these values. Check the date, duration, alarm and selected milestone.',
          'El archivo de calendario no admite estos valores. Revisa la fecha, la duración, el recordatorio y el hito elegido.',
          'Le fichier calendrier ne peut pas représenter ces valeurs. Vérifiez la date, la durée, le rappel et l’étape choisie.',
        ),
      )
      return
    }
    const blob = new Blob([contents], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current)
    downloadUrl.current = url
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'incomeweave-review.ics'
    anchor.hidden = true
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    setErrors({})
    setDownloadMessage(
      localized(
        'Download started. You can keep editing this form until you close it.',
        'La descarga comenzó. Puedes seguir editando el formulario hasta cerrarlo.',
        'Le téléchargement a commencé. Vous pouvez continuer à modifier le formulaire avant de le fermer.',
      ),
    )
  }

  const errorList = Object.values(errors).filter(Boolean)

  return (
    <Dialog title={monthlyCopy(locale).schedule} close={close} t={t}>
      <form className="rv-form" onSubmit={submit} noValidate autoComplete="off">
        <div className="rv-intro">
          <span className="rv-calendarIcon" aria-hidden="true">
            <CalendarBlank size={19} weight="regular" />
          </span>
          <p>
            {localized(
              'Download the .ics file and add it to your calendar. Editing this draft or closing it to discard it won’t change an event you’ve already imported.',
              'Descarga el archivo .ics y añádelo a tu calendario. Editar el borrador o descartarlo al cerrar esta ventana no cambia un evento que ya importaste.',
              'Téléchargez le fichier .ics et ajoutez-le à votre calendrier. Modifier le brouillon ou le supprimer en fermant cette fenêtre ne change rien à un événement déjà importé.',
            )}
          </p>
        </div>

        <div className="rv-dateTime">
          <Field title={localized('Date', 'Fecha', 'Date')}>
            <input
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'rv-date-error' : undefined}
              defaultValue={dateInitial}
              min={dateToday}
              name="date"
              type="date"
              required
            />
            {errors.date && (
              <small className="rv-fieldError" id="rv-date-error">
                {errors.date}
              </small>
            )}
          </Field>
          <Field title={localized('Time', 'Hora', 'Heure')}>
            <input
              aria-invalid={Boolean(errors.time)}
              aria-describedby={
                errors.time ? 'rv-time-error rv-timezone' : 'rv-timezone'
              }
              defaultValue="09:00"
              name="time"
              type="time"
              step={60}
              required
            />
            {errors.time && (
              <small className="rv-fieldError" id="rv-time-error">
                {errors.time}
              </small>
            )}
            <small className="rv-timezone" id="rv-timezone">
              {localized(
                'Local time zone',
                'Zona horaria local',
                'Fuseau horaire local',
              )}{' '}
              · <code>{timezone}</code>
            </small>
          </Field>
        </div>

        <Field
          title={localized(
            'Duration (minutes)',
            'Duración (minutos)',
            'Durée (minutes)',
          )}
        >
          <input
            aria-invalid={Boolean(errors.minutes)}
            aria-describedby={errors.minutes ? 'rv-minutes-error' : undefined}
            defaultValue="30"
            min="1"
            name="minutes"
            inputMode="numeric"
            type="number"
            step="1"
            required
          />
          {errors.minutes && (
            <small className="rv-fieldError" id="rv-minutes-error">
              {errors.minutes}
            </small>
          )}
        </Field>

        <label className="rv-check">
          <input
            checked={alarmEnabled}
            name="alarm"
            type="checkbox"
            value="on"
            onChange={(event) => setAlarmEnabled(event.currentTarget.checked)}
          />
          <span>
            {localized(
              'Add an alarm',
              'Añadir un recordatorio',
              'Ajouter un rappel',
            )}
          </span>
        </label>

        {alarmEnabled && (
          <Field
            title={localized(
              'Minutes before the review',
              'Minutos antes de la revisión',
              'Minutes avant le bilan',
            )}
          >
            <input
              aria-invalid={Boolean(errors.lead)}
              aria-describedby={errors.lead ? 'rv-lead-error' : undefined}
              defaultValue="10"
              min="1"
              name="lead"
              inputMode="numeric"
              type="number"
              step="1"
            />
            {errors.lead && (
              <small className="rv-fieldError" id="rv-lead-error">
                {errors.lead}
              </small>
            )}
          </Field>
        )}

        {plan ? (
          <Field
            title={localized(
              'Optional plan milestone',
              'Hito opcional de la ruta',
              'Étape facultative du plan',
            )}
          >
            <select
              aria-invalid={Boolean(errors.action)}
              aria-describedby={
                errors.action
                  ? 'rv-action-error'
                  : selectedAction
                    ? 'rv-action-preview'
                    : undefined
              }
              name="action"
              value={selectedAction}
              onChange={(event) => setSelectedAction(event.currentTarget.value)}
            >
              <option value="">
                {localized(
                  'General monthly review',
                  'Revisión mensual general',
                  'Bilan mensuel général',
                )}
              </option>
              {planMilestones.map(([title], index) => (
                <option key={index} value={index + 1}>
                  {localized('Month', 'Mes', 'Mois')} {index + 1} · {title}
                </option>
              ))}
            </select>
            {errors.action && (
              <small className="rv-fieldError" id="rv-action-error">
                {errors.action}
              </small>
            )}
          </Field>
        ) : (
          <p className="rv-generalNote">
            {localized(
              'Without a plan, this schedules a general review.',
              'Sin una ruta, esto programa una revisión general.',
              'Sans plan, ce rendez-vous sert à une révision générale.',
            )}
          </p>
        )}

        <div className="rv-eventPreview">
          <span className="rv-previewLabel">
            {localized(
              'Event title',
              'Título del evento',
              'Titre de l’événement',
            )}
          </span>
          <strong>{eventTitle(locale)}</strong>
          {selectedAction && (
            <>
              <span className="rv-previewLabel">
                {localized(
                  'Event description',
                  'Descripción del evento',
                  'Description de l’événement',
                )}
              </span>
              <p className="rv-actionPreview" id="rv-action-preview">
                {planMilestones[Number(selectedAction) - 1]?.[0]}
              </p>
            </>
          )}
        </div>

        {(formError || errorList.length > 0) && (
          <p className="rv-errorSummary" role="alert">
            {formError || errorList[0]}
          </p>
        )}
        {downloadMessage && (
          <p className="rv-success" role="status" aria-live="polite">
            {downloadMessage}
          </p>
        )}

        <div className="rv-buttons">
          <button type="button" className="btn ghost" onClick={close}>
            {t.cancel}
          </button>
          <button type="submit" className="btn bright">
            <DownloadSimple size={18} aria-hidden="true" />
            {localized('Download .ics', 'Descargar .ics', 'Télécharger (.ics)')}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
