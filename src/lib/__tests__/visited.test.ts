import { describe, expect, it } from 'vitest'
import type { Trip } from '../schengen'
import type { AppStorageData } from '../storage'
import { parseBackupJson } from '../storage'
import { addVisitedMark, buildVisited, removeVisitedCity, removeVisitedCountry, visitedStats } from '../visited'

const trip = (extra: Partial<Trip>): Trip => ({ id: 'a', entryDate: '2026-03-01', exitDate: '2026-03-05', ...extra })
const TODAY = '2026-06-01'

describe('Visited places', () => {
  it('counts past and ongoing trips, but not planned or future ones', () => {
    const visited = buildVisited(
      [
        trip({ places: [{ country: 'IT', city: 'Rome' }] }),
        trip({ places: [{ country: 'FR' }], entryDate: TODAY, ongoing: true }),
        trip({ places: [{ country: 'ES' }], isPlanned: true }),
        trip({ places: [{ country: 'PT' }], entryDate: '2026-07-01', exitDate: '2026-07-02' }),
        trip({}),
      ],
      undefined,
      TODAY
    )
    expect(visited.map((c) => c.code)).toEqual(['IT', 'FR'])
  })

  it('merges trips and marks without duplicates', () => {
    const marks = addVisitedMark(addVisitedMark([], 'IT', 'rome'), 'IT', 'Milan')
    const [italy, ...rest] = buildVisited([trip({ places: [{ country: 'IT', city: 'Rome' }] })], marks, TODAY)
    expect(rest).toEqual([])
    expect(italy).toMatchObject({ manual: true, fromTrips: true })
    expect(italy.cities).toEqual([{ name: 'Rome', manual: false }, { name: 'Milan', manual: true }])
  })

  it('adds and removes marks', () => {
    let marks = addVisitedMark(undefined, 'GE', ' Tbilisi ')
    expect(marks).toEqual([{ country: 'GE' }, { country: 'GE', city: 'Tbilisi' }])
    expect(addVisitedMark(marks, 'GE', 'TBILISI')).toBe(marks)
    expect(addVisitedMark(marks, 'ZZ')).toBe(marks)
    marks = removeVisitedCity(marks, 'GE', 'Tbilisi')
    expect(marks).toEqual([{ country: 'GE' }])
    expect(removeVisitedCountry(marks, 'GE')).toEqual([])
  })

  it('counts Schengen separately from the rest of the world', () => {
    const stats = visitedStats(buildVisited([], [{ country: 'IT' }, { country: 'CH' }, { country: 'IE' }], TODAY))
    expect(stats).toMatchObject({ total: 3, schengen: 2, schengenTotal: 29, worldPercent: 2 })
  })

  it('survives a backup with more marks than a trip may hold', () => {
    const visited = 'IT FR ES PT DE AT CH PL CZ SK HU RO'.split(' ').map((country) => ({ country }))
    const data: AppStorageData = {
      version: '2.1',
      activeProfileId: 'p',
      profiles: [{ id: 'p', name: 'Me', color: 'blue', trips: [], visited }],
    }
    expect(parseBackupJson(JSON.stringify(data), data).profiles[0].visited).toEqual(visited)
  })
})
