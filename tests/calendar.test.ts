import { describe, expect, it } from 'vitest'
import { createIcs, eventTitle, type CalendarEvent } from '../src/calendar'
import { example, milestones, suggested } from '../src/model'
import { locales, type Locale } from '../src/types'

const appUrl = 'https://incomeweave.example/herramientas/incomeweave/'
const fixedNow = new Date('2026-01-02T03:04:05.000Z')
const ideas = suggested(example('CAD'))

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    date: '2026-01-15',
    time: '09:30',
    minutes: 60,
    alarm: null,
    locale: 'en-CA',
    action: null,
    uid: '7e5a03c2-e773-4f61-a2ad-6a85f0cf9518',
    ...overrides,
  }
}

function unfold(ics: string): string {
  return ics.replace(/\r\n[ \t]/g, '')
}

function escapeExpectedText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function withTimeZone<T>(timezone: string, action: () => T): T {
  const previousTimezone = process.env.TZ
  process.env.TZ = timezone
  try {
    return action()
  } finally {
    if (previousTimezone === undefined) delete process.env.TZ
    else process.env.TZ = previousTimezone
  }
}

describe('eventTitle', () => {
  it('returns the fixed neutral title for each locale', () => {
    expect(eventTitle('en-CA')).toBe('Monthly review')
    expect(eventTitle('es-MX')).toBe('Revisión mensual')
    expect(eventTitle('fr-CA')).toBe('Bilan mensuel')
  })
})

describe('createIcs', () => {
  it('creates a private event with UTC timestamps and a sanitized app URL', () => {
    const ics = withTimeZone('America/New_York', () =>
      createIcs(
        event({ minutes: 90 }),
        'https://zel:secret@incomeweave.example/herramientas/incomeweave/?email=zel@example.com#private',
        fixedNow,
      ),
    )
    const content = unfold(ics)

    expect(content).toContain('BEGIN:VCALENDAR\r\nVERSION:2.0')
    expect(content).toContain('PRODID:-//IncomeWeave//Calendar//EN')
    expect(content).toContain(
      'UID:7e5a03c2-e773-4f61-a2ad-6a85f0cf9518@incomeweave.invalid',
    )
    expect(content).toContain('DTSTAMP:20260102T030405Z')
    expect(content).toContain('DTSTART:20260115T143000Z')
    expect(content).toContain('DTEND:20260115T160000Z')
    expect(content).toContain('SUMMARY:Monthly review')
    expect(content).toContain('CLASS:PRIVATE')
    expect(content).toContain(
      'URL:https://incomeweave.example/herramientas/incomeweave/',
    )
    expect(content).not.toMatch(/zel|secret|email=|#private|@example\.com/i)
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n')
  })

  it('uses localized titles and omits optional content when not selected', () => {
    const expectedTitles = new Map<Locale, string>([
      ['en-CA', 'Monthly review'],
      ['es-MX', 'Revisión mensual'],
      ['fr-CA', 'Bilan mensuel'],
    ])

    for (const locale of locales) {
      const content = unfold(createIcs(event({ locale }), appUrl, fixedNow))
      expect(content).toContain(`SUMMARY:${expectedTitles.get(locale)}`)
      expect(content).not.toContain('BEGIN:VALARM')
      expect(content).not.toMatch(/^DESCRIPTION:/m)
    }
  })

  it('adds an opt-in DISPLAY alarm with a relative trigger', () => {
    const content = unfold(createIcs(event({ alarm: 15 }), appUrl, fixedNow))
    const alarm = content
      .split('BEGIN:VALARM\r\n')[1]
      ?.split('\r\nEND:VALARM')[0]
    const vevent = content
      .split('BEGIN:VEVENT\r\n')[1]
      ?.split('\r\nBEGIN:VALARM')[0]

    expect(alarm).toContain('ACTION:DISPLAY')
    expect(alarm).toContain('DESCRIPTION:Monthly review')
    expect(alarm).toContain('TRIGGER:-PT15M')
    expect(vevent).not.toContain('DESCRIPTION:')
  })

  it('includes only a selected static milestone in the VEVENT description for all plans and locales', () => {
    for (const locale of locales) {
      for (const idea of ideas) {
        const steps = milestones(locale, idea)
        expect(steps).toHaveLength(12)

        for (const [action] of steps) {
          const content = unfold(
            createIcs(event({ locale, action }), appUrl, fixedNow),
          )
          const vevent = content
            .split('BEGIN:VEVENT\r\n')[1]
            ?.split('\r\nEND:VEVENT')[0]
          expect(vevent).toContain(`DESCRIPTION:${escapeExpectedText(action)}`)
          expect(vevent).not.toContain(`SUMMARY:${action}`)
          expect(vevent).not.toContain('ATTENDEE:')
        }
      }
    }
  })

  it('escapes localized text and folds long UTF-8 lines by octet count', () => {
    const frenchIdea = ideas.find((idea) => idea.kind === 6)
    expect(frenchIdea).toBeDefined()
    const action = milestones('fr-CA', frenchIdea!)[0]![0]
    const ics = createIcs(event({ locale: 'fr-CA', action }), appUrl, fixedNow)
    const content = unfold(ics)
    const physicalLines = ics.split('\r\n').slice(0, -1)

    expect(content).toContain(`DESCRIPTION:${escapeExpectedText(action)}`)
    expect(content).toContain('étudier') // Folded UTF-8 is unfolded without losing accents.
    expect(
      physicalLines.some((line) => Buffer.byteLength(line, 'utf8') > 75),
    ).toBe(false)
    expect(physicalLines.some((line) => line.startsWith(' '))).toBe(true)
  })

  it('rejects CRLF injection and action text outside the localized plan milestones', () => {
    const injectedAction = `${milestones('en-CA', ideas[0]!)[0]![0]}\r\nURL:https://attacker.example/`
    expect(() =>
      createIcs(event({ action: injectedAction }), appUrl, fixedNow),
    ).toThrow(/static localized plan milestone/)
    expect(() =>
      createIcs(
        event({ action: 'Private account balance: 1234' }),
        appUrl,
        fixedNow,
      ),
    ).toThrow(/static localized plan milestone/)
    expect(() =>
      createIcs(
        event({ uid: 'uuid\r\nATTENDEE:mailto:private@example.com' }),
        appUrl,
        fixedNow,
      ),
    ).toThrow(/uid must be a UUID/)
  })

  it('rejects invalid dates, local times, durations, alarms, URLs, and timestamps', () => {
    expect(() =>
      createIcs(event({ date: '2025-02-29' }), appUrl, fixedNow),
    ).toThrow()
    expect(() =>
      createIcs(event({ date: '2024-02-29' }), appUrl, fixedNow),
    ).not.toThrow()
    expect(() =>
      createIcs(event({ time: '24:00' }), appUrl, fixedNow),
    ).toThrow()
    expect(() => createIcs(event({ time: '9:30' }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event({ minutes: 0 }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event({ minutes: -1 }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event({ minutes: 1.5 }), appUrl, fixedNow)).toThrow()
    expect(() =>
      createIcs(event({ minutes: Number.MAX_SAFE_INTEGER }), appUrl, fixedNow),
    ).toThrow()
    expect(() => createIcs(event({ alarm: 0 }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event({ alarm: -10 }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event({ alarm: 2.5 }), appUrl, fixedNow)).toThrow()
    expect(() => createIcs(event(), '/relative/path', fixedNow)).toThrow()
    expect(() => createIcs(event(), 'javascript:alert(1)', fixedNow)).toThrow()
    expect(() => createIcs(event(), appUrl, new Date(Number.NaN))).toThrow()
  })

  it('rejects a local time inside a daylight-saving gap', () => {
    withTimeZone('America/New_York', () => {
      expect(() =>
        createIcs(
          event({ date: '2026-03-08', time: '02:30' }),
          appUrl,
          fixedNow,
        ),
      ).toThrow(/do not exist in the browser local time zone/)
    })
  })
})
