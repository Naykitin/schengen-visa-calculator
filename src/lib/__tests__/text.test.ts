import { describe, expect, it } from 'vitest'
import { sanitizeString } from '../sanitize'
import type { AppStorageData } from '../storage'
import { parseBackupJson } from '../storage'

describe('Text in backups', () => {
  it('keeps apostrophes, quotes and ampersands through repeated imports', () => {
    const text = `Кот-д'Івуар & "Rock" 1 < 2`
    let data: AppStorageData = {
      version: '2.1',
      activeProfileId: 'p',
      profiles: [{ id: 'p', name: "O'Neil", color: 'blue', trips: [{ id: 'a', entryDate: '2026-03-01', exitDate: '2026-03-02', title: text, notes: text }] }],
    }
    for (let i = 0; i < 3; i++) data = parseBackupJson(JSON.stringify(data), data)
    expect(data.profiles[0].name).toBe("O'Neil")
    expect(data.profiles[0].trips[0].title).toBe(text)
    expect(data.profiles[0].trips[0].notes).toBe(text)
  })

  it('repairs text escaped by older versions', () => {
    expect(sanitizeString('L&#39;Aquila')).toBe("L'Aquila")
    expect(sanitizeString('L&amp;amp;#39;Aquila')).toBe("L'Aquila")
  })

  it('still removes tags, including escaped ones', () => {
    expect(sanitizeString('<img src=x onerror=alert(1)>Rome')).toBe('Rome')
    expect(sanitizeString('&lt;script&gt;x&lt;/script&gt;Rome')).toBe('xRome')
  })
})
