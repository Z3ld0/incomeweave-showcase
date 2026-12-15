import catalog from './currencies.json'
import type { Locale } from './types'

const minor: Record<string, number> = catalog.minorUnits
export const currencies = Object.keys(minor)
export const catalogDate = catalog.published
export const featured = ['CAD', 'USD', 'MXN', 'EUR']
export function digits(code: string): number {
  if (!Object.hasOwn(minor, code)) throw new RangeError(code)
  return minor[code]
}
export function currencyNames(locale: Locale) {
  const intl = new Intl.DisplayNames(locale, { type: 'currency' })
  const newer: Record<string, string[]> = {
    VED: [
      'Venezuelan bolívar digital',
      'bolívar digital venezolano',
      'bolivar numérique vénézuélien',
    ],
    ZWG: ['Zimbabwe Gold', 'oro de Zimbabue', 'or du Zimbabwe'],
    XCG: ['Caribbean guilder', 'florín caribeño', 'florin des Caraïbes'],
  }
  return (code: string) =>
    newer[code]?.[locale === 'es-MX' ? 1 : locale === 'fr-CA' ? 2 : 0] ??
    intl.of(code) ??
    code
}
export function decimal(value: bigint, code: string) {
  const n = digits(code)
  if (!n) return value.toString()
  const s = (value < 0n ? -value : value).toString().padStart(n + 1, '0')
  return (value < 0n ? '-' : '') + s.slice(0, -n) + '.' + s.slice(-n)
}
export function inputAmount(value: bigint, code: string, locale: Locale) {
  const s = decimal(value, code)
  return locale === 'fr-CA' ? s.replace('.', ',') : s
}
export function normalizeNumber(raw: string, locale: Locale): string | null {
  const fr = locale === 'fr-CA'
  const s = raw.trim()
  if (fr) {
    if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:,\d+)?$/.test(s))
      return null
    return s.replace(/[ \u00a0\u202f]/g, '').replace(',', '.')
  }
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s)) return null
  return s.replaceAll(',', '')
}
export function parseMoney(
  raw: string,
  code: string,
  locale: Locale,
): bigint | null {
  const s = normalizeNumber(raw, locale)
  if (!s) return null
  const [units, fraction = ''] = s.split('.')
  if (fraction.length > digits(code)) return null
  return BigInt(units + fraction.padEnd(digits(code), '0'))
}
export function money(value: bigint, code: string, locale: Locale) {
  const n = digits(code)
  const fmt = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    currencyDisplay: 'code',
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  })
  const [whole, frac] = decimal(value, code).split('.')
  // BigInt parts keep full precision even beyond Number.MAX_SAFE_INTEGER.
  return fmt
    .formatToParts(whole === '-0' ? -0 : BigInt(whole))
    .map((part) => (part.type === 'fraction' ? frac : part.value))
    .join('')
}
export function percent(ratio: number, locale: Locale) {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(ratio)
}
export function numeric(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    maximumSignificantDigits: 17,
  }).format(value)
}
