import { describe, expect, it } from 'vitest'
import { SCHENGEN_CODES, WORLD_CODES, countryName, formatPlaces, isCountryCode, sanitizePlaces } from '../countries'
import { SUPPORTED_LANGUAGES } from '../i18n'
import { calculateSchengenSummary } from '../schengen'
import type { AppStorageData } from '../storage'
import { parseBackupJson, sanitizeTripsList } from '../storage'

const trip = { id: 'a', entryDate: '2026-03-01', exitDate: '2026-03-10' }

describe('Trip places', () => {
  it('has consistent country lists, named in every app language', () => {
    expect(SCHENGEN_CODES).toHaveLength(29)
    expect(new Set(WORLD_CODES).size).toBe(WORLD_CODES.length)
    expect(WORLD_CODES).toHaveLength(196) // 193 UN members + VA, PS, XK
    expect(SCHENGEN_CODES.every(isCountryCode)).toBe(true)
    expect(SCHENGEN_CODES).not.toContain('IE')
    for (const { code: lang } of SUPPORTED_LANGUAGES) {
      expect(WORLD_CODES.filter((c) => countryName(c, lang) === c)).toEqual([])
    }
  })

  it('keeps old trips without places valid', () => {
    const [saved] = sanitizeTripsList([trip])
    expect(saved.places).toBeUndefined()
    expect(formatPlaces(saved.places, 'en')).toBe('')
  })

  it('drops invalid places and does not escape apostrophes in cities', () => {
    expect(
      sanitizePlaces([
        { country: 'IT', city: " L'Aquila " },
        { country: 'ZZ', city: 'Nowhere' },
        { country: '__proto__' },
        null,
        { country: 'FR', city: '<b>Paris</b>' },
        { country: 'ES', city: '   ' },
      ])
    ).toEqual([{ country: 'IT', city: "L'Aquila" }, { country: 'FR', city: 'Paris' }, { country: 'ES' }])
    expect(sanitizePlaces('IT')).toBeUndefined()
    expect(sanitizePlaces([{ country: '' }])).toBeUndefined()
    expect(sanitizePlaces(Array(50).fill({ country: 'IT' }))).toHaveLength(10)
  })

  it('survives a backup export and import', () => {
    const places = [{ country: 'IT', city: 'Rome' }, { country: 'FR' }]
    const data: AppStorageData = {
      version: '2.1',
      activeProfileId: 'p',
      profiles: [{ id: 'p', name: 'Me', color: 'blue', home: { country: 'ES', city: 'Alicante' }, trips: [{ ...trip, places }] }],
    }
    expect(parseBackupJson(JSON.stringify(data), data).profiles[0].home).toEqual(data.profiles[0].home)
    expect(parseBackupJson(JSON.stringify(data), data).profiles[0].trips[0].places).toEqual(places)
  })

  it('never changes the 90/180 result', () => {
    const withPlaces = { ...trip, places: [{ country: 'IT' }, { country: 'FR' }] }
    expect(calculateSchengenSummary([withPlaces], '2026-03-20').daysUsedInWindow).toBe(
      calculateSchengenSummary([trip], '2026-03-20').daysUsedInWindow
    )
  })

  it('does not throw on malformed country codes', () => {
    expect(countryName('not a code', 'en')).toBe('not a code')
    expect(formatPlaces([{ country: 'IT', city: 'Rome' }], 'en')).toContain('Italy, Rome')
  })
})
