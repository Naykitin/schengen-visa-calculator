import type { AppStorageData } from './storage'

/** What the server stores: it can neither read the data nor work out the sync key from the vault id */
export interface EncryptedPayload {
  enc: 1
  iv: string
  data: string
}

export interface VaultSecrets {
  vaultId: string
  key: CryptoKey
}

const text = new TextEncoder()

const toBase64 = (bytes: Uint8Array) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0))

/** Derives a separate vault id and encryption key. The server gets only the id */
export async function deriveSecrets(syncKey: string): Promise<VaultSecrets> {
  const master = await crypto.subtle.importKey('raw', text.encode(syncKey), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: text.encode('naymad-sync-v1'), info: text.encode(info) })
  const id = new Uint8Array(await crypto.subtle.deriveBits(params('vault-id'), master, 192))
  return {
    vaultId: `e1_${Array.from(id, (byte) => byte.toString(16).padStart(2, '0')).join('')}`,
    key: await crypto.subtle.deriveKey(params('payload'), master, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  }
}

export async function encryptPayload({ key, vaultId }: VaultSecrets, data: AppStorageData): Promise<EncryptedPayload> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: text.encode(vaultId) },
    key,
    text.encode(JSON.stringify(data))
  )
  return { enc: 1, iv: toBase64(iv), data: toBase64(new Uint8Array(sealed)) }
}

export async function decryptPayload({ key, vaultId }: VaultSecrets, payload: EncryptedPayload): Promise<AppStorageData> {
  const opened = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(payload.iv), additionalData: text.encode(vaultId) },
    key,
    fromBase64(payload.data)
  )
  return JSON.parse(new TextDecoder().decode(opened))
}
