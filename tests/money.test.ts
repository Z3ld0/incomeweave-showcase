import { it, expect, describe } from 'vitest'
import {
  currencies,
  currencyNames,
  decimal,
  digits,
  money,
  parseMoney,
  inputAmount,
} from '../src/money'
import { browserLocale } from '../src/i18n'
import { locales } from '../src/types'
import {
  converted,
  example,
  localizedSources,
  milestones,
  suggested,
} from '../src/model'
import { report, printable } from '../src/report'

describe('ISO 4217 and localized amounts', () => {
  it('follows browser priorities with English fallback', () => {
    expect(browserLocale(['de', 'fr-FR', 'es'])).toBe('fr-CA')
    expect(browserLocale(['es-ES'])).toBe('es-MX')
    expect(browserLocale(['it-IT'])).toBe('en-CA')
  })
  it('excludes non-monetary codes and respects SIX minor units', () => {
    for (const code of ['XTS', 'XAU', 'XXX', 'XDR', 'CLF', 'BGN'])
      expect(currencies).not.toContain(code)
    expect(
      ['CAD', 'USD', 'EUR', 'MXN', 'JPY', 'CLP', 'KWD'].map(digits),
    ).toEqual([2, 2, 2, 2, 0, 0, 3])
    for (const l of locales) {
      const label = currencyNames(l)
      for (const c of currencies) {
        expect(label(c)).not.toBe(c)
        const big = 9007199254740993456n
        expect(parseMoney(inputAmount(big, c, l), c, l)).toBe(big)
        expect(money(big, c, l)).toContain(c)
      }
    }
  })
  it('rejects a foreign format or extra digits instead of changing the value', () => {
    expect(parseMoney('30,000.11', 'MXN', 'es-MX')).toBe(3000011n)
    expect(parseMoney('30 000,11', 'CAD', 'fr-CA')).toBe(3000011n)
    expect(parseMoney('12,345', 'KWD', 'fr-CA')).toBe(12345n)
    expect(parseMoney('30,000.11', 'EUR', 'fr-CA')).toBeNull()
    expect(parseMoney('30.000,11', 'EUR', 'es-MX')).toBeNull()
    expect(parseMoney('123,45', 'USD', 'en-CA')).toBeNull()
    expect(parseMoney('1.001', 'CAD', 'en-CA')).toBeNull()
    expect(parseMoney('100.0', 'JPY', 'en-CA')).toBeNull()
    expect(decimal(3n, 'KWD')).toBe('0.003')
  })
  it('preserves source values across translations and applies explicit quotes to scenario amounts', () => {
    const s = example('MXN')
    const amounts = s.sources.map((a) => a.amount)
    for (const l of locales)
      expect(localizedSources(s, l).map((a) => a.amount)).toEqual(amounts)
    const fx = converted(s, {
      from: 'MXN',
      to: 'JPY',
      rate: '7.75',
      origin: 'Test',
      date: '2026-12-15',
    })
    expect(fx.essentials).toBe(124000n)
    expect(fx.sources[0].amount).toBe(167400n)
    expect(s.sources[0].amount).toBe(2160000n)
  })
  it('keeps exported names as text and includes a single 12-month plan', () => {
    const s = example('CAD')
    s.sources[0].name = '<img onerror="alert(1)">'
    for (const l of locales) {
      for (const idea of suggested(s)) {
        expect(milestones(l, idea)).toHaveLength(12)
        const r = report(
          l,
          [s],
          { idea, currency: 'CAD', cap: 0n, schedule: '<script>' },
          false,
        )
        expect(r.sections.at(-1)?.rows).toHaveLength(12)
        expect(printable(r)).not.toMatch(/<img|<script>/i)
        expect(JSON.stringify(r)).toContain('4320.00')
      }
    }
  })
})
