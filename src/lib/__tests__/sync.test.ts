import { describe, expect, it } from 'vitest'
import { SYNC_KEY_PATTERN, buildPairingUrl, generateSyncKey, readSyncKey } from '../sync'

describe('Cloudflare Sync Utilities', () => {
  it('generates valid sync key matching expected pattern', () => {
    const key = generateSyncKey()
    expect(key).toBeDefined()
    expect(key.startsWith('nm_')).toBe(true)
    expect(key.length).toBe(35) // 'nm_' + 32 hex characters
    expect(SYNC_KEY_PATTERN.test(key)).toBe(true)
  })

  it('generates unique sync keys on consecutive calls', () => {
    const key1 = generateSyncKey()
    const key2 = generateSyncKey()
    expect(key1).not.toBe(key2)
  })

  it('constructs correct pairing URL with token', () => {
    const key = 'vg_1234567890abcdef12345678'
    const pairingUrl = buildPairingUrl(key, 'https://example.com/')
    // After "#", so that the browser never sends it
    expect(pairingUrl).toBe(`https://example.com/#sync=${key}`)
    expect(readSyncKey(pairingUrl)).toBe(key)
    expect(readSyncKey(`https://example.com/?sync=${key}`)).toBe(key)
    expect(readSyncKey(` ${key}\n`)).toBe(key)
  })

  it('validates sync key length and alphanumeric constraints', () => {
    const validKey = 'vg_840d1dd48cc4910feccd009b'
    const shortKey = 'vg_123'
    const invalidCharKey = 'vg_840d1dd48cc4910feccd009b<script>'

    expect(SYNC_KEY_PATTERN.test(validKey)).toBe(true)
    expect(SYNC_KEY_PATTERN.test(shortKey)).toBe(false)
    expect(SYNC_KEY_PATTERN.test(invalidCharKey)).toBe(false)
  })
})
