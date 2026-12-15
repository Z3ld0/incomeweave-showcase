import { isSnapshot, type Snapshot } from './snapshots'

export const snapshotKey = 'incomeweave.snapshots.v1'
export type MonthKey = Pick<Snapshot, 'month' | 'kind' | 'sample' | 'currency'>

export function sameMonth(a: MonthKey, b: MonthKey) {
  return (
    a.month === b.month &&
    a.currency === b.currency &&
    a.kind === b.kind &&
    a.sample === b.sample
  )
}

// Only records explicitly chosen for this device ever enter this list.
export function readSaved(): Snapshot[] | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(snapshotKey) ?? '[]')
    if (!Array.isArray(value) || !value.every(isSnapshot)) return null
    if (new Set(value.map((s) => s.id)).size !== value.length) return null
    return value
  } catch {
    return null
  }
}

export function saveOnDevice(
  snapshot: Snapshot,
  keep: boolean,
  replacing?: Snapshot,
) {
  const records = readSaved()
  if (
    !records ||
    records.find((r) => sameMonth(snapshot, r))?.id !== replacing?.id
  )
    throw new Error('Snapshot storage changed')
  const next = records.filter((r) => !sameMonth(snapshot, r))
  if (keep) next.push(snapshot)
  if (next.length) localStorage.setItem(snapshotKey, JSON.stringify(next))
  else localStorage.removeItem(snapshotKey)
  return next
}
