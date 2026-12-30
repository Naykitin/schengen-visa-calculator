import { beforeEach, describe, expect, it, vi } from 'vitest'

const idb = vi.hoisted(() => ({ data: new Map<string, unknown>(), failures: 0 }))
vi.mock('idb-keyval', () => {
  const attempt = () => {
    if (idb.failures > 0) {
      idb.failures--
      throw new Error('Connection to Indexed Database server lost')
    }
  }
  return {
    get: async (key: string) => (attempt(), idb.data.get(key)),
    set: async (key: string, value: unknown) => (attempt(), void idb.data.set(key, structuredClone(value))),
  }
})

import type { AppStorageData } from '../storage'
import { StorageReadError, loadAppStorage, saveAppStorage } from '../storage'

const data = (id: string): AppStorageData => ({
  version: '2.1',
  activeProfileId: 'p',
  profiles: [{ id: 'p', name: 'Me', color: 'blue', trips: [{ id, entryDate: '2026-03-01', exitDate: '2026-03-05' }] }],
})
const load = async () => {
  const { data: loaded, isNew } = await loadAppStorage()
  return { trips: loaded.profiles[0].trips.map((t) => t.id), isNew }
}

describe('Storage that fails', () => {
  beforeEach(() => {
    idb.data.clear()
    idb.failures = 0
    const items = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    })
  })

  it('tells an empty device from a saved one', async () => {
    expect(await load()).toEqual({ trips: [], isNew: true })
    await saveAppStorage(data('a'))
    expect(await load()).toEqual({ trips: ['a'], isNew: false })
  })

  it('survives a short failure', async () => {
    await saveAppStorage(data('a'))
    localStorage.removeItem('schengen_profiles_v2')
    idb.failures = 2
    expect(await load()).toEqual({ trips: ['a'], isNew: false })
  })

  it('uses the mirror, and never returns an empty list instead of an error', async () => {
    await saveAppStorage(data('a'))
    idb.failures = 99
    expect(await load()).toEqual({ trips: ['a'], isNew: false })
    localStorage.removeItem('schengen_profiles_v2')
    await expect(loadAppStorage()).rejects.toBeInstanceOf(StorageReadError)
  })

  it('prefers the mirror when only the mirror got the last change', async () => {
    await saveAppStorage(data('old'))
    idb.failures = 1
    expect(await saveAppStorage(data('new'))).toBe(true)
    expect((await load()).trips).toEqual(['new'])
    await saveAppStorage(data('newest'))
    expect((await load()).trips).toEqual(['newest'])
  })
})
