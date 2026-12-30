import type { TripPlace } from './countries'
import { SCHENGEN_CODES, WORLD_CODES, isCountryCode, sanitizePlaces } from './countries'
import type { Trip } from './schengen'

export const MAX_VISITED = 1000

export interface VisitedCity {
  name: string
  manual: boolean // Marked by hand, so it can be removed. Cities from trips are edited in the trip itself
}

export interface VisitedCountry {
  code: string
  manual: boolean
  fromTrips: boolean
  cities: VisitedCity[]
}

const sameCity = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase()

/** Merges countries of trips that have already started with marks made by hand */
export function buildVisited(trips: Trip[], marks: TripPlace[] | undefined, today: string): VisitedCountry[] {
  const countries = new Map<string, VisitedCountry>()

  const add = (place: TripPlace, manual: boolean) => {
    if (!isCountryCode(place?.country)) return
    let country = countries.get(place.country)
    if (!country) {
      country = { code: place.country, manual: false, fromTrips: false, cities: [] }
      countries.set(place.country, country)
    }
    if (manual) country.manual = true
    else country.fromTrips = true
    const { city } = place
    if (city && !country.cities.some((c) => sameCity(c.name, city))) country.cities.push({ name: city, manual })
  }

  for (const trip of trips) {
    if (trip.isPlanned || trip.entryDate > today) continue
    trip.places?.forEach((place) => add(place, false))
  }
  marks?.forEach((place) => add(place, true))
  return [...countries.values()]
}

/** The country gets its own mark, so it stays visited after its last city is removed */
export function addVisitedMark(marks: TripPlace[] = [], country: string, city = ''): TripPlace[] {
  const [clean] = sanitizePlaces([{ country, city }]) ?? []
  if (!clean) return marks
  const next = [...marks]
  if (!next.some((m) => m.country === country && !m.city)) next.push({ country })
  const name = clean.city
  if (name && !next.some((m) => m.country === country && m.city && sameCity(m.city, name))) next.push(clean)
  return next.length === marks.length || next.length > MAX_VISITED ? marks : next
}

export function removeVisitedCity(marks: TripPlace[] = [], country: string, city: string): TripPlace[] {
  return marks.filter((m) => !(m.country === country && m.city && sameCity(m.city, city)))
}

export function removeVisitedCountry(marks: TripPlace[] = [], country: string): TripPlace[] {
  return marks.filter((m) => m.country !== country)
}

export function visitedStats(countries: VisitedCountry[]) {
  return {
    total: countries.length,
    worldPercent: Math.round((countries.length / WORLD_CODES.length) * 100),
    schengen: countries.filter((c) => SCHENGEN_CODES.includes(c.code)).length,
    schengenTotal: SCHENGEN_CODES.length,
  }
}
