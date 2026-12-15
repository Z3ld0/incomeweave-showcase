import { isSnapshot, sourceShare, type Snapshot } from './snapshots'
import type { Plan, Scenario, Idea } from './model'
import { digits } from './money'
import {
  frequencies,
  levels,
  type Quote,
  type Resources,
  type Source,
} from './types'

export type BackupData = {
  maps?: Scenario[]
  plan?: Plan
  snapshots?: Snapshot[]
}

const backupKeys = ['maps', 'plan', 'snapshots'] as const
const scenarioKeys = [
  'currency',
  'sources',
  'essentials',
  'resources',
  'ideas',
  'history',
] as const
const sourceKeys = [
  'id',
  'name',
  'payer',
  'currency',
  'amount',
  'frequency',
  'hours',
  'stability',
  'enabled',
  'kind',
] as const
const resourcesKeys = ['skills', 'hours', 'capital'] as const
const ideaKeys = [
  'kind',
  'skills',
  'capital',
  'hours',
  'weeks',
  'difficulty',
  'risk',
  'scale',
] as const
const planKeys = ['idea', 'currency', 'cap', 'schedule'] as const
const quoteKeys = ['from', 'to', 'rate', 'date', 'origin'] as const
const snapshotKeys = [
  'id',
  'month',
  'currency',
  'kind',
  'sample',
  'total',
  'leading',
  'leader',
  'payerShare',
  'coverage',
  'expenseKey',
  'scenarioKey',
  'fxKey',
] as const

function record(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return false
  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return false
  return Reflect.ownKeys(value).every((key) => {
    if (typeof key !== 'string') return false
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    return !!descriptor && 'value' in descriptor && descriptor.enumerable
  })
}

function denseArray(value: unknown): value is unknown[] {
  if (!Array.isArray(value)) return false
  const keys = Reflect.ownKeys(value).filter((key) => key !== 'length')
  if (keys.length !== value.length) return false
  return keys.every((key, index) => {
    if (key !== String(index)) return false
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    return !!descriptor && 'value' in descriptor && descriptor.enumerable
  })
}

function hasExactKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = [],
): boolean {
  const keys = Reflect.ownKeys(value)
  if (keys.some((key) => typeof key !== 'string')) return false
  const allowed = new Set([...required, ...optional])
  if (keys.some((key) => !allowed.has(key as string))) return false
  return required.every((key) => Object.hasOwn(value, key))
}

function validCurrency(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) return false
  try {
    digits(value)
    return true
  } catch {
    return false
  }
}

function validHours(value: unknown, positive = false): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    (positive ? value > 0 : value >= 0)
  )
}

function validSkills(value: unknown, allowEmpty: boolean): value is string {
  if (typeof value !== 'string') return false
  if (value === '') return allowEmpty
  const parts = value.split(',')
  if (!parts.every((part) => /^(?:0|[1-5])$/.test(part))) return false
  return new Set(parts).size === parts.length
}

function validIndex(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 6
}

function validateSource(value: unknown, currency: string): Source | null {
  if (!record(value) || !hasExactKeys(value, sourceKeys)) return null
  if (
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    typeof value.name !== 'string' ||
    (!value.name.trim() && !/^demo-[0-3]$/.test(value.id)) ||
    typeof value.payer !== 'string' ||
    !value.payer.trim() ||
    value.currency !== currency ||
    typeof value.amount !== 'bigint' ||
    value.amount < 0n ||
    !frequencies.includes(value.frequency as Source['frequency']) ||
    !validHours(value.hours) ||
    !levels.includes(value.stability as Source['stability']) ||
    typeof value.enabled !== 'boolean' ||
    !validIndex(value.kind)
  )
    return null
  return {
    id: value.id,
    name: value.name,
    payer: value.payer,
    currency,
    amount: value.amount,
    frequency: value.frequency as Source['frequency'],
    hours: value.hours,
    stability: value.stability as Source['stability'],
    enabled: value.enabled,
    kind: value.kind,
  }
}

function validateResources(value: unknown): Resources | null {
  if (!record(value) || !hasExactKeys(value, resourcesKeys)) return null
  if (
    !validSkills(value.skills, true) ||
    (value.hours !== null && !validHours(value.hours)) ||
    (value.capital !== null &&
      (typeof value.capital !== 'bigint' || value.capital < 0n))
  )
    return null
  return {
    skills: value.skills,
    hours: value.hours as number | null,
    capital: value.capital as bigint | null,
  }
}

function validateIdea(value: unknown): Idea | null {
  if (!record(value) || !hasExactKeys(value, ideaKeys)) return null
  if (
    !validIndex(value.kind) ||
    !validSkills(value.skills, false) ||
    typeof value.capital !== 'bigint' ||
    value.capital < 0n ||
    !validHours(value.hours, true) ||
    !validHours(value.weeks, true) ||
    ![0, 1, 2].includes(value.difficulty as number) ||
    ![0, 1, 2].includes(value.risk as number) ||
    ![0, 1, 2].includes(value.scale as number)
  )
    return null
  return {
    kind: value.kind,
    skills: value.skills,
    capital: value.capital,
    hours: value.hours,
    weeks: value.weeks,
    difficulty: value.difficulty as number,
    risk: value.risk as number,
    scale: value.scale as number,
  }
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || month < 1 || month > 12 || day < 1) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return day <= days[month - 1]
}

function validateQuote(value: unknown): Quote | null {
  if (!record(value) || !hasExactKeys(value, quoteKeys)) return null
  if (
    !validCurrency(value.from) ||
    !validCurrency(value.to) ||
    typeof value.rate !== 'string' ||
    !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value.rate) ||
    !validDate(value.date) ||
    typeof value.origin !== 'string' ||
    !value.origin.trim()
  )
    return null
  const [whole, fraction = ''] = value.rate.split('.')
  if (BigInt(`${whole}${fraction}`) <= 0n) return null
  return {
    from: value.from,
    to: value.to,
    rate: value.rate,
    date: value.date,
    origin: value.origin,
  }
}

function validateScenario(value: unknown): Scenario | null {
  if (!record(value) || !hasExactKeys(value, scenarioKeys)) return null
  if (
    !validCurrency(value.currency) ||
    !denseArray(value.sources) ||
    (value.essentials !== null &&
      (typeof value.essentials !== 'bigint' || value.essentials < 0n)) ||
    !denseArray(value.ideas) ||
    !denseArray(value.history)
  )
    return null
  const resources = validateResources(value.resources)
  if (!resources) return null
  const sources = value.sources.map((source) =>
    validateSource(source, value.currency as string),
  )
  if (sources.some((source) => source === null)) return null
  const ideas = value.ideas.map(validateIdea)
  if (ideas.some((idea) => idea === null)) return null
  if (new Set(ideas.map((idea) => idea?.kind)).size !== ideas.length) return null
  const history = value.history.map(validateQuote)
  if (history.some((quote) => quote === null)) return null
  const validHistory = history as Quote[]
  if (
    validHistory.some(
      (quote, index) =>
        index > 0 && quote.from !== validHistory[index - 1].to,
    ) ||
    (validHistory.length > 0 &&
      validHistory[validHistory.length - 1].to !== value.currency)
  )
    return null
  const validSources = sources as Source[]
  if (new Set(validSources.map((source) => source.id)).size !== validSources.length)
    return null
  return {
    currency: value.currency,
    sources: validSources,
    essentials: value.essentials as bigint | null,
    resources,
    ideas: ideas as Idea[],
    history: validHistory,
  }
}

function validatePlan(value: unknown): Plan | null {
  if (!record(value) || !hasExactKeys(value, planKeys)) return null
  const idea = validateIdea(value.idea)
  if (
    !idea ||
    !validCurrency(value.currency) ||
    typeof value.cap !== 'bigint' ||
    value.cap < idea.capital ||
    typeof value.schedule !== 'string' ||
    !value.schedule.trim()
  )
    return null
  return { idea, currency: value.currency, cap: value.cap, schedule: value.schedule }
}

function validateSnapshot(value: unknown): Snapshot | null {
  if (!record(value) || !hasExactKeys(value, snapshotKeys) || !isSnapshot(value))
    return null
  const total = BigInt(value.total as string)
  const leading = BigInt(value.leading as string)
  const share = sourceShare(value)
  if (
    total < 0n ||
    (total > 0n &&
      (leading <= 0n ||
        value.payerShare === null ||
        share === null ||
        value.payerShare < share)) ||
    (value.coverage !== null && value.expenseKey === null)
  )
    return null
  return {
    id: value.id as string,
    month: value.month as string,
    currency: value.currency as string,
    kind: value.kind as Snapshot['kind'],
    sample: value.sample as boolean,
    total: value.total as string,
    leading: value.leading as string,
    leader: value.leader as string | null,
    payerShare: value.payerShare as number | null,
    coverage: value.coverage as number | null,
    expenseKey: value.expenseKey as string | null,
    scenarioKey: value.scenarioKey as string | null,
    fxKey: value.fxKey as string | null,
  }
}

/** Validates and copies a backup so later async crypto cannot observe mutations. */
export function validateBackupData(value: unknown): BackupData | null {
  if (!record(value) || !hasExactKeys(value, [], backupKeys)) return null
  const backup: BackupData = {}
  if (Object.hasOwn(value, 'maps')) {
    if (!denseArray(value.maps)) return null
    const maps = value.maps.map(validateScenario)
    if (maps.some((map) => map === null)) return null
    const validMaps = maps as Scenario[]
    if (
      validMaps.length === 0 ||
      new Set(validMaps.map((map) => map.currency)).size !== validMaps.length
    )
      return null
    backup.maps = validMaps
  }
  if (Object.hasOwn(value, 'plan')) {
    const plan = validatePlan(value.plan)
    if (!plan) return null
    backup.plan = plan
  }
  if (Object.hasOwn(value, 'snapshots')) {
    if (!denseArray(value.snapshots) || value.snapshots.length === 0)
      return null
    const snapshots = value.snapshots.map(validateSnapshot)
    if (snapshots.some((snapshot) => snapshot === null)) return null
    const validSnapshots = snapshots as Snapshot[]
    if (
      new Set(validSnapshots.map((snapshot) => snapshot.id)).size !==
        validSnapshots.length ||
      new Set(
        validSnapshots.map((snapshot) =>
          JSON.stringify([
            snapshot.month,
            snapshot.kind,
            snapshot.sample,
            snapshot.currency,
          ]),
        ),
      ).size !== validSnapshots.length
    )
      return null
    backup.snapshots = validSnapshots
  }
  if (Object.keys(backup).length === 0) return null
  return backup
}
