import { del, get, set } from 'idb-keyval'
import type { AppStorageData } from './storage'
import { isPristine, mergeData, sameData } from './syncMerge'
import type { EncryptedPayload } from './vaultCrypto'
import { decryptPayload, deriveSecrets, encryptPayload } from './vaultCrypto'

export const SYNC_KEY_PATTERN = /^[a-zA-Z0-9_-]{10,64}$/

/** Keys made before encryption start with vg_. Only for them the server may hold a readable copy */
const KEY_PREFIX = 'nm_'
const mayHaveReadableCopy = (syncKey: string) => !syncKey.startsWith(KEY_PREFIX)

const SYNC_KEY_STORAGE = 'schengen_sync_key_v1'
const LAST_SYNC_STORAGE = 'schengen_last_sync_timestamp'
const AUTO_SYNC_STORAGE = 'schengen_auto_sync_enabled'

/**
 * Generate a random, cryptographically strong sync key
 */
export function generateSyncKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `${KEY_PREFIX}${hex}`
}

/**
 * Load stored sync preferences
 */
export function loadSyncPreferences(): {
  syncKey: string | null
  autoSync: boolean
  lastSyncTime: number | null
} {
  if (typeof window === 'undefined') {
    return { syncKey: null, autoSync: false, lastSyncTime: null }
  }

  const syncKey = localStorage.getItem(SYNC_KEY_STORAGE)
  const autoSync = localStorage.getItem(AUTO_SYNC_STORAGE) !== 'false'
  const lastSyncStr = localStorage.getItem(LAST_SYNC_STORAGE)
  const lastSyncTime = lastSyncStr ? parseInt(lastSyncStr, 10) : null

  return { syncKey, autoSync, lastSyncTime }
}

/**
 * Save sync preferences
 */
export function saveSyncPreferences(
  syncKey: string | null,
  autoSync: boolean,
  lastSyncTime?: number
): void {
  if (typeof window === 'undefined') return

  if (syncKey) {
    localStorage.setItem(SYNC_KEY_STORAGE, syncKey)
    localStorage.setItem(AUTO_SYNC_STORAGE, autoSync ? 'true' : 'false')
    if (lastSyncTime) {
      localStorage.setItem(LAST_SYNC_STORAGE, lastSyncTime.toString())
    }
  } else {
    localStorage.removeItem(SYNC_KEY_STORAGE)
    localStorage.removeItem(AUTO_SYNC_STORAGE)
    localStorage.removeItem(LAST_SYNC_STORAGE)
  }
}

/** Lets the app show a translated text instead of a technical one */
export type SyncErrorCode = 'notFound' | 'deleted' | 'damaged' | 'busy' | 'limit' | 'server'

export class SyncError extends Error {
  constructor(readonly code: SyncErrorCode) {
    super(`Sync: ${code}`)
  }
}

interface RemoteVault<T> {
  payload: T
  updatedAt: number
}

const vaultUrl = (id: string) => `/api/sync/${encodeURIComponent(id)}`

function failure(response: Response): SyncError {
  return new SyncError(response.status === 429 ? 'limit' : 'server')
}

/** Reads a vault from Cloudflare D1, null when there is none */
async function fetchVault<T>(id: string): Promise<RemoteVault<T> | null> {
  // The unique address also gets past service workers of older versions, which cached these answers
  const response = await fetch(`${vaultUrl(id)}?t=${Date.now()}`, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) return null
  if (!response.ok) throw failure(response)
  return response.json()
}

/** Writes only if the stored version is still `baseUpdatedAt` (null: only if there is no vault yet) */
async function pushVault(id: string, payload: EncryptedPayload, updatedAt: number, baseUpdatedAt: number | null): Promise<boolean> {
  const response = await fetch(vaultUrl(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload, updatedAt, baseUpdatedAt }),
  })
  if (response.status === 409) return false
  if (!response.ok) throw failure(response)
  return true
}

async function deleteVault(id: string): Promise<void> {
  const response = await fetch(vaultUrl(id), { method: 'DELETE' })
  if (!response.ok) throw failure(response)
}

/** Removes the cloud copy for good, together with the unencrypted one of older versions */
export async function deleteCloudData(syncKey: string): Promise<void> {
  const { vaultId } = await deriveSecrets(syncKey)
  await deleteVault(vaultId)
  if (mayHaveReadableCopy(syncKey)) await deleteVault(syncKey)
}

/** What this device and the cloud both had after the last successful sync */
export interface SyncBase {
  syncKey: string
  updatedAt: number
  payload: AppStorageData
  encrypted?: boolean // Missing in bases saved before encryption
}

const SYNC_BASE_KEY = 'schengen_sync_base_v1'
const MAX_ATTEMPTS = 4

export const syncBaseStore = {
  load: async (): Promise<SyncBase | null> => (await get<SyncBase>(SYNC_BASE_KEY)) ?? null,
  save: (base: SyncBase): Promise<void> => set(SYNC_BASE_KEY, base),
  clear: (): Promise<void> => del(SYNC_BASE_KEY),
}

function checkPayload(payload: AppStorageData): AppStorageData {
  if (!Array.isArray(payload?.profiles) || payload.profiles.length === 0) throw new SyncError('damaged')
  return payload
}

/**
 * Brings this device and the cloud to the same state and returns it. The cloud is always read first:
 * opening the app on a device with old data must never overwrite newer data. Returns the same `local`
 * object when nothing has to change here.
 */
export async function synchronize(
  syncKey: string,
  local: AppStorageData,
  options: { mustExist?: boolean; store?: Pick<typeof syncBaseStore, 'load' | 'save'> } = {}
): Promise<{ data: AppStorageData; updatedAt: number }> {
  const store = options.store ?? syncBaseStore
  const saved = await store.load()
  const base = saved?.syncKey === syncKey ? saved : null
  const secrets = await deriveSecrets(syncKey)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const sealed = await fetchVault<EncryptedPayload>(secrets.vaultId)
    // Older versions stored readable data under the key itself. Each device moves it over once
    const legacy = base?.encrypted || !mayHaveReadableCopy(syncKey) ? null : await fetchVault<AppStorageData>(syncKey)
    if (!sealed && !legacy) {
      if (options.mustExist) throw new SyncError('notFound')
      // Deleted on another device: creating it again would undo that
      if (base?.encrypted) throw new SyncError('deleted')
    }

    let remote: AppStorageData | null = null
    if (sealed) {
      try {
        remote = checkPayload(await decryptPayload(secrets, sealed.payload))
      } catch {
        throw new SyncError('damaged')
      }
    }

    let merged = local
    const combine = (payload: AppStorageData, isBase: boolean) => {
      if (!base && isPristine(merged)) merged = payload
      else if (!isBase) merged = mergeData(base?.payload ?? null, merged, payload)
    }
    if (legacy) combine(checkPayload(legacy.payload), base?.updatedAt === legacy.updatedAt)
    if (remote && sealed) combine(remote, Boolean(base?.encrypted) && base?.updatedAt === sealed.updatedAt)
    const data = sameData(merged, local) ? local : merged

    let updatedAt = sealed?.updatedAt ?? 0
    if (!remote || !sameData(data, remote)) {
      // Always later than the cloud version, even if the clock of this device is behind
      updatedAt = Math.max(Date.now(), updatedAt + 1)
      const written = await pushVault(secrets.vaultId, await encryptPayload(secrets, data), updatedAt, sealed?.updatedAt ?? null)
      // Another device was faster: read its version and merge again
      if (!written) continue
    }
    // Only now is everything from the readable copy safely stored in the encrypted one
    if (legacy) await deleteVault(syncKey)
    await store.save({ syncKey, updatedAt, payload: data, encrypted: true })
    return { data, updatedAt }
  }
  throw new SyncError('busy')
}

/**
 * Takes a pairing key out of the address (#sync=…, or ?sync=… in links of older versions). The part after
 * "#" is never sent to the server, so the key does not get into its logs.
 */
export function extractSyncKeyFromUrl(): string | null {
  if (typeof window === 'undefined') return null

  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const token = hash.get('sync') ?? query.get('sync')
  if (token === null) return null
  query.delete('sync')
  hash.delete('sync')
  const [search, fragment] = [query.toString(), hash.toString()]
  window.history.replaceState({}, '', window.location.pathname + (search && `?${search}`) + (fragment && `#${fragment}`))
  return SYNC_KEY_PATTERN.test(token) ? token : null
}

/** Build shareable pairing URL */
export function buildPairingUrl(syncKey: string, baseUrl = `${window.location.origin}/`): string {
  return `${baseUrl}#sync=${encodeURIComponent(syncKey)}`
}

/** Accepts both a bare key and a whole pairing link */
export function readSyncKey(input: string): string {
  const match = input.match(/[?&#]sync=([a-zA-Z0-9_-]+)/)
  return (match ? match[1] : input.replace(/[^a-zA-Z0-9_-]/g, '')).slice(0, 64)
}
