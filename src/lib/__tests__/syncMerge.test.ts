import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Trip } from '../schengen'
import type { AppStorageData, Profile } from '../storage'
import type { SyncBase } from '../sync'
import { synchronize } from '../sync'
import { mergeData } from '../syncMerge'

const trip = (id: string, extra: Partial<Trip> = {}): Trip => ({ id, entryDate: '2026-03-01', exitDate: '2026-03-05', ...extra })
const data = (trips: Trip[], extra: Partial<Profile> = {}): AppStorageData => ({
  version: '2.1',
  activeProfileId: 'p',
  profiles: [{ id: 'p', name: 'Me', color: 'blue', trips, ...extra }],
})
const ids = (d: AppStorageData) => d.profiles[0].trips.map((t) => t.id).sort()

describe('Merging devices', () => {
  const base = data([trip('a'), trip('b')], { visited: [{ country: 'IT' }, { country: 'FR' }] })

  it('keeps additions and deletions of both devices', () => {
    const local = data([trip('a'), trip('b'), trip('c')], { visited: [{ country: 'IT' }] })
    const remote = data([trip('a'), trip('d')], { visited: [{ country: 'IT' }, { country: 'FR' }, { country: 'DE' }] })
    const merged = mergeData(base, local, remote)
    expect(ids(merged)).toEqual(['a', 'c', 'd'])
    expect(merged.profiles[0].visited).toEqual([{ country: 'IT' }, { country: 'DE' }])
  })

  it('merges different fields of one trip and prefers an edit to a deletion', () => {
    const local = data([trip('a', { title: 'Mine' }), trip('b', { notes: 'edited' })])
    const remote = data([trip('a', { places: [{ country: 'DE' }], exitDate: '2026-03-09' })])
    const merged = mergeData(base, local, remote).profiles[0].trips
    expect(merged[0]).toMatchObject({ title: 'Mine', places: [{ country: 'DE' }], exitDate: '2026-03-09' })
    expect(merged[1]).toMatchObject({ id: 'b', notes: 'edited' })
  })

  it('takes dates of one trip from one device', () => {
    const local = data([trip('a', { entryDate: '2026-05-01', exitDate: '2026-05-10' })])
    const remote = data([trip('a', { exitDate: '2026-03-07' })])
    expect(mergeData(data([trip('a')]), local, remote).profiles[0].trips[0]).toMatchObject({
      entryDate: '2026-05-01',
      exitDate: '2026-05-10',
    })
  })

  it('loses nothing when the common version is unknown', () => {
    const local = data([trip('a'), trip('x')], { visited: [{ country: 'ES' }] })
    const remote = data([trip('a', { places: [{ country: 'DE' }] }), trip('y')], { home: { country: 'ES' } })
    const merged = mergeData(null, local, remote)
    expect(ids(merged)).toEqual(['a', 'x', 'y'])
    expect(merged.profiles[0].trips.find((t) => t.id === 'a')?.places).toEqual([{ country: 'DE' }])
    expect(merged.profiles[0]).toMatchObject({ home: { country: 'ES' }, visited: [{ country: 'ES' }] })
  })
})

describe('Sync between devices', () => {
  let cloud: { payload: AppStorageData; updatedAt: number } | null
  let writes: number
  let beforeWrite: (() => void) | null

  const device = () => {
    let saved: SyncBase | null = null
    const store = { load: async () => saved, save: async (b: SyncBase) => void (saved = structuredClone(b)) }
    return (local: AppStorageData) => synchronize('vg_test_key_1', local, { store }).then((r) => r.data)
  }

  beforeEach(() => {
    cloud = null
    writes = 0
    beforeWrite = null
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      if (init.method === 'GET') return cloud ? reply(200, cloud) : reply(404, {})
      beforeWrite?.()
      beforeWrite = null
      const body = JSON.parse(String(init.body))
      if ((cloud?.updatedAt ?? null) !== body.baseUpdatedAt) return reply(409, { conflict: true })
      cloud = { payload: body.payload, updatedAt: body.updatedAt }
      writes++
      return reply(200, { success: true })
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('does not overwrite newer data when an outdated device opens', async () => {
    const [phone, laptop] = [device(), device()]
    const start = data([trip('a')])
    await phone(start)
    const onLaptop = await laptop(start)
    const edited = await phone(data([trip('a', { places: [{ country: 'DE' }] })], { visited: [{ country: 'ES' }] }))
    expect(await laptop(onLaptop)).toEqual(edited)
    expect(cloud?.payload).toEqual(edited)
    expect(writes).toBe(2)
  })

  it('repeats the merge when another device writes in between', async () => {
    const [phone, laptop] = [device(), device()]
    await phone(data([trip('a')]))
    await laptop(data([trip('a')]))
    beforeWrite = () => (cloud = { payload: data([trip('a'), trip('phone')]), updatedAt: cloud!.updatedAt + 1 })
    expect(ids(await laptop(data([trip('a'), trip('laptop')])))).toEqual(['a', 'laptop', 'phone'])
    expect(ids(cloud!.payload)).toEqual(['a', 'laptop', 'phone'])
  })

  it('works when the clock of a device is behind', async () => {
    const phone = device()
    await phone(data([trip('a')]))
    cloud!.updatedAt = Date.now() + 86400000
    expect(ids(await phone(data([trip('a'), trip('b')])))).toEqual(['a', 'b'])
    expect(ids(cloud!.payload)).toEqual(['a', 'b'])
  })

  it('takes the cloud copy on an empty device and refuses damaged cloud data', async () => {
    await device()(data([trip('a')]))
    expect(ids(await device()(data([])))).toEqual(['a'])
    cloud = { payload: { broken: true } as unknown as AppStorageData, updatedAt: 1 }
    await expect(device()(data([trip('b')]))).rejects.toThrow('damaged')
    expect(cloud.updatedAt).toBe(1)
  })
})
