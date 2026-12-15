export const locales = ['en-CA', 'es-MX', 'fr-CA'] as const
export type Locale = (typeof locales)[number]
export const frequencies = [
  'weekly',
  'biweekly',
  'twiceMonthly',
  'monthly',
  'quarterly',
  'yearly',
  'bonus',
  'once',
] as const
export type Frequency = (typeof frequencies)[number]
export const levels = ['low', 'medium', 'high'] as const
export type Level = (typeof levels)[number]
export type Source = {
  id: string
  name: string
  payer: string
  currency: string
  amount: bigint
  frequency: Frequency
  hours: number
  stability: Level
  enabled: boolean
  kind: number
}
export type Row = Source & {
  monthly: bigint
  share: number
  currentShare: number
}
export type Group = {
  payer: string
  monthly: bigint
  current: bigint
  share: number
  currentShare: number
}
export type Summary = {
  currency: string
  rows: Row[]
  groups: Group[]
  extras: Source[]
  total: bigint
  current: bigint
  lost: bigint
  essentials: bigint | null
  coverage: number | null
  baselineCoverage: number | null
  gap: bigint | null
}
export type Resources = {
  skills: string
  hours: number | null
  capital: bigint | null
}
export type Needs = { skills: string; hours: number; capital: bigint }
export type Quote = {
  from: string
  to: string
  rate: string
  date: string
  origin: string
}
