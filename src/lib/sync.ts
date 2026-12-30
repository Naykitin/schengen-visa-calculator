import { del, get, set } from 'idb-keyval'
import type { AppStorageData } from './storage'
import { isPristine, mergeData, sameData } from './syncMerge'

const SYNC_KEY_STORAGE = 'schengen_sync_key_v1'
const LAST_SYNC_STORAGE = 'schengen_last_sync_timestamp'
const AUTO_SYNC_STORAGE = 'schengen_auto_sync_enabled'

export interface SyncStatus {
  enabled: boolean
  syncKey: string | null
  lastSyncTime: number | null
  isSyncing: boolean
  error: string | null
}

/**
 * Generate a random, cryptographically strong sync key
 */
export function generateSyncKey(): string {
  const bytes = new Uint8Array(12)
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < 12; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `vg_${hex}`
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

export class VaultNotFoundError extends Error {}

/**
 * Pull vault data from Cloudflare D1
 */
export async function fetchRemoteVault(
  syncKey: string
): Promise<{ payload: AppStorageData; updatedAt: number }> {
  const response = await fetch(`/api/sync/${encodeURIComponent(syncKey)}?t=${Date.now()}`, {
    // The unique address also gets past service workers of older versions, which cached these answers
    method: 'GET',
    cache: 'no-store',
    headers: { 'Accept': 'application/json' },
  })

  if (!response.ok) {
    if (response.status === 404) {
      throw new VaultNotFoundError('Vault not found on server')
    }
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error || `Server error (${response.status})`)
  }

  const result = await response.json()
  return result
}

/**
 * Push local data to Cloudflare D1
 */
export async function pushLocalVault(
  syncKey: string,
  payload: AppStorageData,
  updatedAt: number = Date.now(),
  /** Version this change is based on, null for a new vault. The server refuses if it has moved on */
  baseUpdatedAt?: number | null
): Promise<{ success: boolean; conflict?: boolean; remoteData?: AppStorageData; remoteUpdatedAt?: number }> {
  const response = await fetch(`/api/sync/${encodeURIComponent(syncKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload, updatedAt, baseUpdatedAt }),
  })

  if (response.status === 409) {
    // Conflict: remote version is newer
    const conflictResult = await response.json().catch(() => ({}))
    return {
      success: false,
      conflict: true,
      remoteData: conflictResult.payload,
      remoteUpdatedAt: conflictResult.updatedAt,
    }
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error || `Sync error (${response.status})`)
  }

  return { success: true }
}

/** What this device and the cloud both had after the last successful sync */
export interface SyncBase {
  syncKey: string
  updatedAt: number
  payload: AppStorageData
}

const SYNC_BASE_KEY = 'schengen_sync_base_v1'
const MAX_ATTEMPTS = 4

export const syncBaseStore = {
  load: async (): Promise<SyncBase | null> => (await get<SyncBase>(SYNC_BASE_KEY)) ?? null,
  save: (base: SyncBase): Promise<void> => set(SYNC_BASE_KEY, base),
  clear: (): Promise<void> => del(SYNC_BASE_KEY),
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

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let remote: { payload: AppStorageData; updatedAt: number } | null = null
    try {
      remote = await fetchRemoteVault(syncKey)
    } catch (err) {
      if (options.mustExist || !(err instanceof VaultNotFoundError)) throw err
    }
    if (remote && !(Array.isArray(remote.payload?.profiles) && remote.payload.profiles.length > 0)) {
      throw new Error('Cloud data is damaged, nothing was changed')
    }

    let merged = local
    if (remote) {
      if (!base && isPristine(local)) merged = remote.payload
      else if (base?.updatedAt !== remote.updatedAt) merged = mergeData(base?.payload ?? null, local, remote.payload)
    }
    const data = sameData(merged, local) ? local : merged

    if (remote && sameData(data, remote.payload)) {
      await store.save({ syncKey, updatedAt: remote.updatedAt, payload: data })
      return { data, updatedAt: remote.updatedAt }
    }
    // Always later than the cloud version, even if the clock of this device is behind
    const updatedAt = Math.max(Date.now(), (remote?.updatedAt ?? 0) + 1)
    const result = await pushLocalVault(syncKey, data, updatedAt, remote?.updatedAt ?? null)
    if (result.success) {
      await store.save({ syncKey, updatedAt, payload: data })
      return { data, updatedAt }
    }
    // Another device was faster: read its version and merge again
  }
  throw new Error('Could not sync, please try again')
}

/**
 * Check if the current URL has a pairing sync token (?sync=...)
 */
export function extractSyncKeyFromUrl(): string | null {
  if (typeof window === 'undefined') return null

  const urlParams = new URLSearchParams(window.location.search)
  const token = urlParams.get('sync')
  if (token && token.length >= 10) {
    // Remove token from query parameters to keep address bar clean
    urlParams.delete('sync')
    const newQuery = urlParams.toString()
    const newUrl = window.location.pathname + (newQuery ? `?${newQuery}` : '') + window.location.hash
    window.history.replaceState({}, '', newUrl)
    return token
  }

  return null
}

/**
 * Build shareable pairing URL
 */
export function buildPairingUrl(syncKey: string, baseUrl?: string): string {
  if (baseUrl) {
    return `${baseUrl}?sync=${encodeURIComponent(syncKey)}`
  }
  if (typeof window === 'undefined') {
    return `/?sync=${encodeURIComponent(syncKey)}`
  }
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}?sync=${encodeURIComponent(syncKey)}`
}
