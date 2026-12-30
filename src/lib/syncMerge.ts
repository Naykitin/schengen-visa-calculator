import type { TripPlace } from './countries'
import type { Trip } from './schengen'
import type { AppStorageData, Profile } from './storage'

/** JSON with sorted keys and without undefined, so that equal data always gives equal text */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined)
    return `{${entries
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)

/** The open profile is a preference of the device, not a change of data */
export function sameData(a: AppStorageData, b: AppStorageData): boolean {
  return same(a.profiles, b.profiles)
}

/** Takes the side that changed. When both did, this device wins; without a common base, the cloud does */
function pick<T>(base: T | undefined, local: T | undefined, remote: T | undefined, hasBase: boolean): T | undefined {
  if (!hasBase) return remote ?? local
  return same(local, base) ? remote : local
}

/**
 * Merges lists of records. An item missing on one side was deleted there if it was in the base, and
 * added on the other side if it was not. A deletion gives way to an edit made on the other device.
 */
function mergeList<T>(
  base: T[] | undefined,
  local: T[],
  remote: T[],
  keyOf: (item: T) => string,
  mergeItem: (base: T | undefined, local: T, remote: T) => T
): T[] {
  const index = (list: T[]) => new Map(list.map((item) => [keyOf(item), item]))
  const [b, l, r] = [index(base ?? []), index(local), index(remote)]
  const result: T[] = []
  for (const key of new Set([...l.keys(), ...r.keys()])) {
    const [was, mine, theirs] = [b.get(key), l.get(key), r.get(key)]
    if (mine !== undefined && theirs !== undefined) result.push(mergeItem(was, mine, theirs))
    else {
      const left = (mine ?? theirs) as T
      if (was === undefined || !same(left, was)) result.push(left)
    }
  }
  return result
}

function mergeTrip(base: Trip | undefined, local: Trip, remote: Trip): Trip {
  const hasBase = base !== undefined
  // Dates and status only make sense together, so they come from one device
  const when = ({ entryDate, exitDate, isPlanned, ongoing }: Trip) => ({ entryDate, exitDate, isPlanned, ongoing })
  return {
    ...remote,
    ...local,
    ...pick(base && when(base), when(local), when(remote), hasBase)!,
    title: pick(base?.title, local.title, remote.title, hasBase),
    notes: pick(base?.notes, local.notes, remote.notes, hasBase),
    places: pick(base?.places, local.places, remote.places, hasBase),
  }
}

const markKey = (place: TripPlace) => `${place.country}|${place.city?.toLocaleLowerCase() ?? ''}`

function mergeProfile(base: Profile | undefined, local: Profile, remote: Profile): Profile {
  const hasBase = base !== undefined
  const merged: Record<string, unknown> = {}
  for (const key of new Set([...Object.keys(remote), ...Object.keys(local)]) as Set<keyof Profile>) {
    merged[key] = pick<unknown>(base?.[key], local[key], remote[key], hasBase)
  }
  return {
    ...(merged as unknown as Profile),
    trips: mergeList(base?.trips, local.trips ?? [], remote.trips ?? [], (trip) => trip.id, mergeTrip),
    visited:
      local.visited || remote.visited
        ? mergeList(base?.visited, local.visited ?? [], remote.visited ?? [], markKey, (_, mine) => mine)
        : undefined,
  }
}

/** Three-way merge. `base` is what both devices had after the last sync, or null when it is unknown */
export function mergeData(base: AppStorageData | null, local: AppStorageData, remote: AppStorageData): AppStorageData {
  const profiles = mergeList(base?.profiles, local.profiles, remote.profiles, (p) => p.id, mergeProfile)
  const kept = profiles.length > 0 ? profiles : remote.profiles
  const activeProfileId = [local.activeProfileId, remote.activeProfileId].find((id) => kept.some((p) => p.id === id))
  return { ...local, profiles: kept, activeProfileId: activeProfileId ?? kept[0].id }
}

/** A device where nothing has been entered yet simply takes the cloud copy */
export function isPristine(data: AppStorageData): boolean {
  return data.profiles.every((p) => !p.trips?.length && !p.visited?.length && !p.home)
}
