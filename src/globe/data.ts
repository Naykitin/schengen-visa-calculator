import type { TripPlace } from '../lib/countries'
import { SCHENGEN_CODES, WORLD_CODES, awayPlaces, countryName, isCountryCode, sanitizePlaces } from '../lib/countries'
import type { Language } from '../lib/i18n'
import type { Trip } from '../lib/schengen'
import { buildSchengenDaysMap, fromDateString, toDateString } from '../lib/schengen'
import { buildVisited } from '../lib/visited'
import { subDays } from 'date-fns'
import { cityKey, cityKeys } from './cityKey'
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

export type CountryKind = 'visited' | 'planned' | 'home' | 'current'
/** 'trips' shows only what is in trips; 'visited' shows every country ever visited */
export type MapView = 'trips' | 'visited'

export interface Stop {
  label: string
  lat: number
  lon: number
  planned: boolean
  start?: boolean // The plane takes off here; there is no flight from the previous stop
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

function findCity(cities: CityData, country: string, name: string): [number, number] | undefined {
  const list = cities[country] ?? {}
  const key = cityKeys(name).find((k) => k && Object.hasOwn(list, k))
  return key ? list[key] : undefined
}

let countryKeys: Map<string, string> | null = null

/** Country by its name in any app language or Russian, which many titles are written in */
function findCountry(name: string): string | undefined {
  if (!countryKeys) {
    countryKeys = new Map()
    for (const lang of ['en', 'uk', 'de', 'fr', 'pl', 'ru'] as Language[]) {
      for (const code of WORLD_CODES) countryKeys.set(cityKey(countryName(code, lang)), code)
    }
  }
  return countryKeys.get(cityKey(name))
}

/**
 * Reads places from a trip title such as "Alicante — Köln", "Italy (Rome, Florence)" or "🇩🇪 Germany".
 * A name found in several countries is skipped rather than guessed.
 */
export function detectPlaces(title: string, cities: CityData, schengenOnly: boolean): TripPlace[] {
  const allowed = (code: string) => isCountryCode(code) && (!schengenOnly || SCHENGEN_CODES.includes(code))
  const found: TripPlace[] = []
  const flags = title.match(/[\u{1f1e6}-\u{1f1ff}]{2}/gu) ?? []
  for (const flag of flags) {
    const country = [...flag].map((c) => String.fromCharCode(c.codePointAt(0)! - 0x1f1a5)).join('')
    if (allowed(country)) found.push({ country })
  }

  const read = (text: string): boolean => {
    const country = findCountry(text)
    if (country) {
      if (allowed(country)) found.push({ country })
      return true
    }
    let matches = Object.keys(cities).filter((code) => allowed(code) && findCity(cities, code, text))
    if (matches.length > 1) {
      const mentioned = matches.filter((code) => found.some((p) => p.country === code))
      if (mentioned.length === 1) matches = mentioned
    }
    if (matches.length !== 1) return false
    found.push({ country: matches[0], city: text })
    return true
  }
  for (const part of title.replace(/[\u{1f1e6}-\u{1f1ff}]/gu, ' ').split(/[—–→>,;:/|()+&]|\s-\s/)) {
    const text = part.trim()
    // "Düsseldorf-Weeze": try the whole name first, then its parts
    if (text.length > 1 && !read(text) && text.includes('-')) text.split('-').forEach((p) => p.trim().length > 3 && read(p.trim()))
  }

  // Drop repeats, and a bare country when one of its cities was found
  const unique = found.filter(
    (p, i) =>
      found.findIndex((q) => q.country === p.country && q.city === p.city) === i &&
      (p.city || !found.some((q) => q.country === p.country && q.city))
  )
  return sanitizePlaces(unique) ?? []
}

/** Coordinates of the city, or the middle of the country when the city is unknown */
export function locatePlace(place: TripPlace, { world, cities }: MapData): { lat: number; lon: number } | null {
  const city = findCity(cities, place.country, place.city ?? '')
  if (city) return { lat: city[0] / 100, lon: city[1] / 100 }
  const country = world.c.find((c) => c[0] === place.country)
  return country ? { lat: country[1], lon: country[2] } : null
}

/**
 * Route through trip places by date. With a known home every trip takes off from it, and the way back is
 * not drawn. Without one, trips are joined into a single line.
 */
export function buildStops(trips: Trip[], data: MapData, today: string, lang: Language, home?: TripPlace): Stop[] {
  const toStop = (place: TripPlace, planned: boolean): Stop | null => {
    const point = locatePlace(place, data)
    return point && { ...point, label: place.city || countryName(place.country, lang), planned }
  }
  const homeStop = home && toStop(home, false)
  const sorted = trips.filter((t) => t.places?.length).sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  let stops: Stop[] = []
  for (const trip of sorted) {
    const planned = Boolean(trip.isPlanned) || trip.entryDate > today
    if (homeStop) stops.push({ ...homeStop, start: true })
    for (const place of awayPlaces(trip.places, home)) {
      const stop = toStop(place, planned)
      const last = stops[stops.length - 1]
      if (stop && !(last && last.lat === stop.lat && last.lon === stop.lon)) stops.push(stop)
    }
  }
  // A take-off with no flight after it: the trip stayed at home
  stops = stops.filter((stop, i) => !stop.start || (stops[i + 1] && !stops[i + 1].start))
  if (stops.length <= MAX_STOPS) return stops
  const recent = stops.slice(-MAX_STOPS)
  return homeStop ? recent.slice(recent.findIndex((stop) => stop.start)) : recent
}

export function buildKinds(
  view: MapView,
  trips: Trip[],
  marks: TripPlace[] | undefined,
  today: string,
  homeCountry?: string
): Record<string, CountryKind> {
  const kinds: Record<string, CountryKind> = {}
  if (view === 'trips') trips.forEach((trip) => trip.places?.forEach((p) => (kinds[p.country] = 'planned')))
  for (const country of buildVisited(trips, view === 'visited' ? marks : undefined, today)) kinds[country.code] = 'visited'
  if (homeCountry) kinds[homeCountry] = 'home'
  if (view === 'trips') {
    const now = trips.find((trip) => trip.ongoing && trip.entryDate <= today)
    const place = now && awayPlaces(now.places, homeCountry ? { country: homeCountry } : undefined).at(-1)
    if (place) kinds[place.country] = 'current'
  }
  return kinds
}

/** The 180-day window, oldest day first: true for each day spent in Schengen */
export function buildRing(trips: Trip[], referenceDate: string): boolean[] {
  const days = buildSchengenDaysMap(trips, referenceDate)
  const end = fromDateString(referenceDate)
  return Array.from({ length: RING_DAYS }, (_, i) => days.has(toDateString(subDays(end, RING_DAYS - 1 - i))))
}
