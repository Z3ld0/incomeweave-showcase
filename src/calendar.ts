import { example, milestones, suggested } from './model'
import { locales, type Locale } from './types'

export type CalendarEvent = {
  date: string
  time: string
  minutes: number
  alarm: number | null
  locale: Locale
  action: string | null
  uid: string
}

const titles: Record<Locale, string> = {
  'en-CA': 'Monthly review',
  'es-MX': 'Revisión mensual',
  'fr-CA': 'Bilan mensuel',
}
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const utf8 = new TextEncoder()
const actionCache = new Map<Locale, Set<string>>()

function assertLocale(value: unknown): asserts value is Locale {
  if (!locales.some((locale) => locale === value)) {
    throw new RangeError('locale must be a supported IncomeWeave locale')
  }
}

function actionsFor(locale: Locale): Set<string> {
  const cached = actionCache.get(locale)
  if (cached) return cached

  const sampleIdeas = suggested(example('CAD'))
  const actions = new Set(
    sampleIdeas.flatMap((idea) =>
      milestones(locale, idea).map(([action]) => action),
    ),
  )
  actionCache.set(locale, actions)
  return actions
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

// RFC 5545 section 3.1 limits content lines to 75 UTF-8 octets and folds at character boundaries.
function foldLine(line: string): string {
  const physicalLines: string[] = []
  let current = ''
  let octets = 0

  for (const character of line) {
    const characterOctets = utf8.encode(character).length
    if (octets + characterOctets > 75) {
      physicalLines.push(current)
      current = ' '
      octets = 1
    }
    current += character
    octets += characterOctets
  }

  physicalLines.push(current)
  return physicalLines.join('\r\n')
}

function localStart(date: string, time: string): Date {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time)
  if (!dateMatch || !timeMatch) {
    throw new RangeError('date must be YYYY-MM-DD and time must be HH:mm')
  }

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hour = Number(timeMatch[1])
  const minute = Number(timeMatch[2])
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new RangeError('date is not a real calendar date')
  }

  const start = new Date(0)
  start.setFullYear(year, month - 1, day)
  start.setHours(hour, minute, 0, 0)
  if (
    !Number.isFinite(start.getTime()) ||
    start.getFullYear() !== year ||
    start.getMonth() !== month - 1 ||
    start.getDate() !== day ||
    start.getHours() !== hour ||
    start.getMinutes() !== minute
  ) {
    throw new RangeError(
      'date and time do not exist in the browser local time zone',
    )
  }

  return start
}

function utcDateTime(value: Date): string {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new RangeError('date-time is outside the supported range')
  }

  const year = value.getUTCFullYear()
  if (year < 1 || year > 9999) {
    throw new RangeError('iCalendar UTC date-time must have a four-digit year')
  }

  const two = (part: number) => String(part).padStart(2, '0')
  return `${String(year).padStart(4, '0')}${two(value.getUTCMonth() + 1)}${two(value.getUTCDate())}T${two(value.getUTCHours())}${two(value.getUTCMinutes())}${two(value.getUTCSeconds())}Z`
}

function appUri(appUrl: string): string {
  if (typeof appUrl !== 'string' || appUrl.length === 0) {
    throw new TypeError('appUrl must be an absolute HTTP or HTTPS URL')
  }

  let url: URL
  try {
    url = new URL(appUrl)
  } catch {
    throw new TypeError('appUrl must be an absolute HTTP or HTTPS URL')
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.origin === 'null'
  ) {
    throw new TypeError('appUrl must be an absolute HTTP or HTTPS URL')
  }
  return `${url.origin}${url.pathname}`
}

export function eventTitle(locale: Locale): string {
  assertLocale(locale)
  return titles[locale]
}

export function createIcs(
  event: CalendarEvent,
  appUrl: string,
  now?: Date,
): string {
  if (!event || typeof event !== 'object') {
    throw new TypeError('event is required')
  }
  assertLocale(event.locale)
  if (typeof event.uid !== 'string' || !uuidPattern.test(event.uid)) {
    throw new RangeError('uid must be a UUID')
  }
  if (!Number.isSafeInteger(event.minutes) || event.minutes <= 0) {
    throw new RangeError('minutes must be a positive safe integer')
  }
  if (
    event.alarm !== null &&
    (!Number.isSafeInteger(event.alarm) || event.alarm <= 0)
  ) {
    throw new RangeError('alarm must be null or a positive safe integer')
  }
  if (event.action !== null) {
    if (
      typeof event.action !== 'string' ||
      !actionsFor(event.locale).has(event.action)
    ) {
      throw new RangeError('action must be a static localized plan milestone')
    }
  }

  const start = localStart(event.date, event.time)
  const durationMilliseconds = event.minutes * 60_000
  if (!Number.isSafeInteger(durationMilliseconds)) {
    throw new RangeError('minutes exceed the precise date-time range')
  }
  const end = new Date(start.getTime() + durationMilliseconds)
  const stamp = now === undefined ? new Date() : now
  const startValue = utcDateTime(start)
  const endValue = utcDateTime(end)
  const stampValue = utcDateTime(stamp)
  const title = eventTitle(event.locale)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IncomeWeave//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.uid.toLowerCase()}@incomeweave.invalid`,
    `DTSTAMP:${stampValue}`,
    `DTSTART:${startValue}`,
    `DTEND:${endValue}`,
    `SUMMARY:${escapeText(title)}`,
    'CLASS:PRIVATE',
    `URL:${appUri(appUrl)}`,
  ]

  if (event.action !== null) {
    lines.push(`DESCRIPTION:${escapeText(event.action)}`)
  }

  if (event.alarm !== null) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(title)}`,
      `TRIGGER:-PT${event.alarm}M`,
      'END:VALARM',
    )
  }

  lines.push('END:VEVENT', 'END:VCALENDAR')
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}
