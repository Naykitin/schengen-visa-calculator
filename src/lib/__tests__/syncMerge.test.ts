import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Trip } from '../schengen'
import type { AppStorageData, Profile } from '../storage'
import type { SyncBase } from '../sync'
import { deleteCloudData, generateSyncKey, synchronize } from '../sync'
import { mergeData } from '../syncMerge'
import type { EncryptedPayload, VaultSecrets } from '../vaultCrypto'
import { decryptPayload, deriveSecrets, encryptPayload } from '../vaultCrypto'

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
  const KEY = 'vg_test_key_1'
  type Vault = { payload: unknown; updatedAt: number }
  let vaults: Map<string, Vault>
  let writes: number
  let beforeWrite: (() => Promise<void>) | null
  let secrets: VaultSecrets

  const cloud = () => vaults.get(secrets.vaultId)!
  const cloudData = () => decryptPayload(secrets, cloud().payload as EncryptedPayload)
  const device = (saved: SyncBase | null = null) => {
    const store = { load: async () => saved, save: async (b: SyncBase) => void (saved = structuredClone(b)) }
    return (local: AppStorageData, mustExist = false) => synchronize(KEY, local, { store, mustExist }).then((r) => r.data)
  }

  beforeEach(async () => {
    vaults = new Map()
    writes = 0
    beforeWrite = null
    secrets = await deriveSecrets(KEY)
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const id = url.split('/').pop()!.split('?')[0]
      if (init.method === 'GET') return vaults.has(id) ? reply(200, vaults.get(id)) : reply(404, {})
      if (init.method === 'DELETE') return reply(200, { success: vaults.delete(id) })
      await beforeWrite?.()
      beforeWrite = null
      const body = JSON.parse(String(init.body))
      if ((vaults.get(id)?.updatedAt ?? null) !== body.baseUpdatedAt) return reply(409, { conflict: true })
      vaults.set(id, { payload: body.payload, updatedAt: body.updatedAt })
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
    expect(await cloudData()).toEqual(edited)
    expect(writes).toBe(2)
  })

  it('repeats the merge when another device writes in between', async () => {
    const [phone, laptop] = [device(), device()]
    await phone(data([trip('a')]))
    await laptop(data([trip('a')]))
    beforeWrite = async () => {
      const payload = await encryptPayload(secrets, data([trip('a'), trip('phone')]))
      vaults.set(secrets.vaultId, { payload, updatedAt: cloud().updatedAt + 1 })
    }
    expect(ids(await laptop(data([trip('a'), trip('laptop')])))).toEqual(['a', 'laptop', 'phone'])
    expect(ids(await cloudData())).toEqual(['a', 'laptop', 'phone'])
  })

  it('works when the clock of a device is behind', async () => {
    const phone = device()
    await phone(data([trip('a')]))
    cloud().updatedAt = Date.now() + 86400000
    expect(ids(await phone(data([trip('a'), trip('b')])))).toEqual(['a', 'b'])
    expect(ids(await cloudData())).toEqual(['a', 'b'])
  })

  it('takes the cloud copy on an empty device and refuses damaged cloud data', async () => {
    await device()(data([trip('a')]))
    expect(ids(await device()(data([])))).toEqual(['a'])
    vaults.set(secrets.vaultId, { payload: { broken: true }, updatedAt: 1 })
    await expect(device()(data([trip('b')]))).rejects.toMatchObject({ code: 'damaged' })
    expect(cloud().updatedAt).toBe(1)
  })

  it('sends nothing readable: neither trips nor the key', async () => {
    await device()(data([trip('a', { title: 'Secret holiday' })]))
    const stored = JSON.stringify([...vaults])
    expect(stored).not.toContain('Secret holiday')
    expect(stored).not.toContain(KEY)
    const other = await deriveSecrets('vg_test_key_2')
    await expect(decryptPayload(other, cloud().payload as EncryptedPayload)).rejects.toThrow()
  })

  it('never tells the server a key made by this version', async () => {
    const asked: string[] = []
    const answer = fetch
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => (asked.push(url), answer(url, init)))
    const key = generateSyncKey()
    await synchronize(key, data([trip('a')]), { store: { load: async () => null, save: async () => {} } })
    await deleteCloudData(key)
    expect(asked).toHaveLength(3)
    expect(asked.join()).not.toContain(key)
  })

  it('moves readable data of older versions into the encrypted vault', async () => {
    const old = data([trip('a'), trip('b')])
    vaults.set(KEY, { payload: old, updatedAt: 5 })
    // Deleted here since the last sync of the older version
    const phone = device({ syncKey: KEY, updatedAt: 5, payload: old })
    expect(ids(await phone(data([trip('a'), trip('c')])))).toEqual(['a', 'c'])
    expect(vaults.has(KEY)).toBe(false)

    // The second device is updated later and has its own change
    const laptop = device({ syncKey: KEY, updatedAt: 5, payload: old })
    expect(ids(await laptop(data([trip('a'), trip('b'), trip('d')])))).toEqual(['a', 'c', 'd'])
    expect(ids(await cloudData())).toEqual(['a', 'c', 'd'])
  })

  it('keeps the readable copy when the encrypted one could not be written', async () => {
    vaults.set(KEY, { payload: data([trip('a')]), updatedAt: 5 })
    beforeWrite = async () => {
      throw new Error('offline')
    }
    await expect(device()(data([]))).rejects.toThrow('offline')
    expect(vaults.has(KEY)).toBe(true)
  })

  it('does not bring back data deleted from the cloud, and reports an unknown key', async () => {
    const phone = device()
    await phone(data([trip('a')]))
    vaults.clear()
    await expect(phone(data([trip('a')]))).rejects.toMatchObject({ code: 'deleted' })
    await expect(device()(data([trip('a')]), true)).rejects.toMatchObject({ code: 'notFound' })
    expect(vaults.size).toBe(0)
  })
})
