import { locales, type Locale } from './types'

const key = 'incomeweave.language'
export function localeStored() {
  try {
    const value = localStorage.getItem(key)
    return locales.find((l) => l === value)
  } catch {
    return undefined
  }
}
export function prefer(locale: Locale) {
  try {
    localStorage.setItem(key, locale)
  } catch {
    /* In-memory selection remains usable. */
  }
}
