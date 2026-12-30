import { describe, expect, it } from 'vitest'
import cities from '../../globe/cities.json'
import type { MapData } from '../../globe/data'
import { buildKinds, buildRing, buildStops, detectPlaces, locatePlace } from '../../globe/data'
import world from '../../globe/world.json'
import { awayPlaces, suggestHome } from '../countries'
import type { Trip } from '../schengen'
import { calculateSchengenSummary } from '../schengen'

const data = { world, cities } as unknown as MapData
const TODAY = '2026-06-01'
const trip = (extra: Partial<Trip>): Trip => ({ id: 'a', entryDate: '2026-03-01', exitDate: '2026-03-05', ...extra })

describe('Travel map data', () => {
  it('finds cities in every app language and falls back to the country', () => {
    const rome = locatePlace({ country: 'IT', city: 'Rome' }, data)
    expect(rome?.lat).toBeCloseTo(41.89, 1)
    for (const city of ['Рим', 'Rom', 'Rzym', 'roma ']) expect(locatePlace({ country: 'IT', city }, data)).toEqual(rome)
    expect(locatePlace({ country: 'PL', city: 'Краків' }, data)).toEqual(locatePlace({ country: 'PL', city: 'Krakow' }, data))
    const italy = locatePlace({ country: 'IT' }, data)
    expect(locatePlace({ country: 'IT', city: 'No such town' }, data)).toEqual(italy)
    expect(locatePlace({ country: 'IT', city: 'constructor' }, data)).toEqual(italy)
    expect(locatePlace({ country: 'TV' }, data)).toBeNull()
  })

  it('reads places from trip titles', () => {
    const read = (title: string) => detectPlaces(title, data.cities, true)
    expect(read('Аликанте — Кёльн')).toEqual([{ country: 'ES', city: 'Аликанте' }, { country: 'DE', city: 'Кёльн' }])
    expect(read('Аликанте — Дюссельдорф-Веце')).toEqual([{ country: 'ES', city: 'Аликанте' }, { country: 'DE', city: 'Дюссельдорф' }])
    expect(read('Аликанте — Падерборн')).toEqual([{ country: 'ES', city: 'Аликанте' }, { country: 'DE', city: 'Падерборн' }])
    expect(read('🇩🇪 Germany')).toEqual([{ country: 'DE' }])
    expect(read('Italy (Rome, Florence)')).toEqual([{ country: 'IT', city: 'Rome' }, { country: 'IT', city: 'Florence' }])
    expect(read('Konferencja, Warszawa')).toEqual([{ country: 'PL', city: 'Warszawa' }])
    for (const title of ['Vacation', 'Отпуск с семьёй', 'London - Tokyo', '']) expect(read(title)).toEqual([])
    for (const place of read('Аликанте — Падерборн')) {
      expect(locatePlace(place, data)).not.toEqual(locatePlace({ country: place.country }, data))
    }
  })

  it('builds the route by date and marks future trips as planned', () => {
    const trips = [
      trip({ entryDate: '2026-07-01', exitDate: '2026-07-02', places: [{ country: 'PT', city: 'Lisbon' }] }),
      trip({ places: [{ country: 'IT', city: 'Rome' }, { country: 'IT', city: 'Rome' }, { country: 'FR' }] }),
      trip({}),
    ]
    expect(buildStops(trips, data, TODAY, 'en').map((s) => [s.label, s.planned])).toEqual([
      ['Rome', false],
      ['France', false],
      ['Lisbon', true],
    ])
    expect(buildStops(trips.slice(1), data, TODAY, 'en', { country: 'ES' }).map((s) => s.label)).toEqual(['Spain', 'Rome', 'France'])
    trips.push(trip({ entryDate: '2026-05-25', ongoing: true, places: [{ country: 'BE' }, { country: 'DE' }] }))
    expect(buildKinds('trips', trips, [{ country: 'GE' }], TODAY, 'ES')).toEqual({
      PT: 'planned',
      IT: 'visited',
      FR: 'visited',
      BE: 'visited',
      DE: 'current',
      ES: 'home',
    })
    expect(buildKinds('visited', trips, [{ country: 'GE' }], TODAY)).toEqual({
      IT: 'visited',
      FR: 'visited',
      BE: 'visited',
      DE: 'visited',
      GE: 'visited',
    })
  })

  it('takes off from home on every trip without choosing it', () => {
    const home = { country: 'ES', city: 'Alicante' }
    const trips = [
      trip({ places: [{ country: 'DE', city: 'Köln' }] }),
      trip({ entryDate: '2026-04-01', exitDate: '2026-04-05', places: [{ country: 'ES' }, { country: 'DE', city: 'Paderborn' }, { country: 'ES' }] }),
      trip({ entryDate: '2026-05-01', exitDate: '2026-05-05', places: [{ country: 'ES', city: 'Madrid' }] }),
    ]
    expect(buildStops(trips, data, TODAY, 'en', home).map((s) => [s.label, Boolean(s.start)])).toEqual([
      ['Alicante', true],
      ['Köln', false],
      ['Alicante', true],
      ['Paderborn', false],
      ['Alicante', true],
      ['Madrid', false],
    ])
    const long = Array.from({ length: 20 }, (_, i) => trip({ id: String(i), places: [{ country: 'DE' }] }))
    expect(buildStops(long, data, TODAY, 'en', home)[0].start).toBe(true)
  })

  it('suggests home from where trips start', () => {
    const titles = ['Аликанте — Кёльн', 'Аликанте — Дюссельдорф-Веце', 'Аликанте — Падерборн', 'Валенсия — Кёльн', '🇩🇪 Germany']
    const places = titles.map((title) => detectPlaces(title, data.cities, true))
    expect(suggestHome(places)).toEqual({ country: 'ES', city: 'Аликанте' })
    expect(suggestHome(places.slice(0, 1))).toBeNull()
    expect(suggestHome([[{ country: 'IT' }], [{ country: 'FR' }], undefined])).toBeNull()
    expect(awayPlaces(places[3], { country: 'ES' })).toEqual([{ country: 'DE', city: 'Кёльн' }])
  })

  it('draws the same number of days as the calculator', () => {
    const trips = [
      trip({}),
      trip({ id: 'b', entryDate: '2025-11-20', exitDate: '2025-12-10' }),
      trip({ id: 'c', entryDate: '2026-05-25', ongoing: true }),
    ]
    const ring = buildRing(trips, TODAY)
    expect(ring).toHaveLength(180)
    expect(ring.filter(Boolean)).toHaveLength(calculateSchengenSummary(trips, TODAY).daysUsedInWindow)
    expect(ring[179]).toBe(true)
  })
})
