import type { TripPlace } from '../lib/countries'
import { countryName } from '../lib/countries'
import type { Language } from '../lib/i18n'
import type { Trip } from '../lib/schengen'
import { buildSchengenDaysMap, fromDateString, toDateString } from '../lib/schengen'
import { buildVisited } from '../lib/visited'
import { subDays } from 'date-fns'
import { cityKey } from './cityKey'
import citiesUrl from './cities.json?url'
import worldUrl from './world.json?url'

export interface WorldData {
  c: Array<[code: string, lat: number, lon: number, independent: number]>
  lines: Array<[countryIndex: number, lonLat: number[]]> // outlines, degrees * 100
  dots: number[] // lon * 100, lat * 100, country index, size
}
export type CityData = Record<string, Record<string, [lat: number, lon: number]>> // degrees * 100

export interface MapData {
  world: WorldData
  cities: CityData
}

export type CountryKind = 'visited' | 'planned' | 'home'

export interface Stop {
  label: string
  lat: number
  lon: number
  planned: boolean
}

const MAX_STOPS = 15
export const RING_DAYS = 180

let cache: Promise<MapData> | null = null

export function loadMapData(): Promise<MapData> {
  cache ??= Promise.all(
    [worldUrl, citiesUrl].map(async (url) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Map data: ${response.status}`)
      return response.json()
    })
  )
    .then(([world, cities]) => ({ world, cities }))
    .catch((err) => {
      cache = null // allow another attempt
      throw err
    })
  return cache
}

/** Coordinates of the city, or the middle of the country when the city is unknown */
export function locatePlace(place: TripPlace, { world, cities }: MapData): { lat: number; lon: number } | null {
  const list = cities[place.country] ?? {}
  const key = cityKey(place.city ?? '')
  const city = Object.hasOwn(list, key) ? list[key] : undefined
  if (city) return { lat: city[0] / 100, lon: city[1] / 100 }
  const country = world.c.find((c) => c[0] === place.country)
  return country ? { lat: country[1], lon: country[2] } : null
}

/** Route through trip places by date. Residents fly from home and back; visitors have no known home */
export function buildStops(
  trips: Trip[],
  data: MapData,
  today: string,
  lang: Language,
  homeCountry?: string
): Stop[] {
  const toStop = (place: TripPlace, planned: boolean): Stop | null => {
    const point = locatePlace(place, data)
    return point && { ...point, label: place.city || countryName(place.country, lang), planned }
  }
  const stops: Stop[] = []
  const push = (stop: Stop | null) => {
    const last = stops[stops.length - 1]
    if (stop && !(last && last.lat === stop.lat && last.lon === stop.lon)) stops.push(stop)
  }
  const sorted = trips.filter((t) => t.places?.length).sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  for (const trip of sorted) {
    const planned = Boolean(trip.isPlanned) || trip.entryDate > today
    if (homeCountry) push(toStop({ country: homeCountry }, planned))
    trip.places?.forEach((place) => push(toStop(place, planned)))
    if (homeCountry && !trip.ongoing) push(toStop({ country: homeCountry }, planned))
  }
  return stops.slice(-MAX_STOPS)
}

export function buildKinds(
  trips: Trip[],
  marks: TripPlace[] | undefined,
  today: string,
  homeCountry?: string
): Record<string, CountryKind> {
  const kinds: Record<string, CountryKind> = {}
  for (const trip of trips) trip.places?.forEach((p) => (kinds[p.country] = 'planned'))
  for (const country of buildVisited(trips, marks, today)) kinds[country.code] = 'visited'
  if (homeCountry) kinds[homeCountry] = 'home'
  return kinds
}

/** The 180-day window, oldest day first: true for each day spent in Schengen */
export function buildRing(trips: Trip[], referenceDate: string): boolean[] {
  const days = buildSchengenDaysMap(trips, referenceDate)
  const end = fromDateString(referenceDate)
  return Array.from({ length: RING_DAYS }, (_, i) => days.has(toDateString(subDays(end, RING_DAYS - 1 - i))))
}
