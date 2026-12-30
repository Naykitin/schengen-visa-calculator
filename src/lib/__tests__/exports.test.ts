import { describe, expect, it } from 'vitest'
import { buildCalendar, tripEvents } from '../calendarFile'
import { buildPdf } from '../pdfFile'
import type { Trip } from '../schengen'
import { calculateSchengenSummary, lastLegalDay, simulateTrip } from '../schengen'

const trip = (entryDate: string, exitDate: string, extra: Partial<Trip> = {}): Trip => ({ id: entryDate, entryDate, exitDate, ...extra })

describe('Last legal day', () => {
  const leave = (trips: Trip[], date: string) => lastLegalDay(calculateSchengenSummary(trips, date))
  const live = (entryDate: string) => trip(entryDate, entryDate, { ongoing: true })

  it('counts both the first and the last day', () => {
    expect(leave([live('2026-01-01')], '2026-01-01')).toBe('2026-03-31') // 90 days: 31 + 28 + 31
    expect(leave([live('2026-01-01')], '2026-03-30')).toBe('2026-03-31')
    expect(leave([live('2026-01-01')], '2026-03-31')).toBe('2026-03-31')
    expect(leave([live('2026-01-01')], '2026-04-01')).toBeNull()
  })

  it('agrees with the check of a whole trip', () => {
    const past = [trip('2025-10-01', '2025-11-09'), trip('2025-12-05', '2025-12-20')]
    for (const today of ['2026-02-01', '2026-02-20', '2026-03-05']) {
      const last = leave([...past, live('2026-02-01')], today)!
      expect(simulateTrip(past, '2026-02-01', last).isValid).toBe(true)
      const next = new Date(Date.parse(last) + 86400000).toISOString().slice(0, 10)
      expect(simulateTrip(past, '2026-02-01', next).isValid).toBe(false)
    }
  })

  it('says nothing outside Schengen', () => {
    expect(leave([trip('2026-01-01', '2026-01-10')], '2026-02-01')).toBeNull()
  })
})

describe('Calendar file', () => {
  it('writes whole days with an exclusive end, reminders and safe text', () => {
    const file = buildCalendar(
      [{ id: 'trip_1<', title: 'Rome, Milan; "x"\nBEGIN:VEVENT', start: '2026-02-27', end: '2026-02-28', reminders: [10] }],
      new Date('2026-01-01T10:00:00.123Z')
    )
    expect(file).toContain('DTSTAMP:20260101T100000Z\r\n')
    expect(file).toContain('DTSTART;VALUE=DATE:20260227\r\nDTEND;VALUE=DATE:20260301\r\n')
    expect(file).toContain('SUMMARY:Rome\\, Milan\\; "x"\\nBEGIN:VEVENT\r\n')
    expect(file).toContain('TRIGGER:-P9DT15H')
    expect(file.match(/^BEGIN:VEVENT/gm)).toHaveLength(1)
  })

  it('folds long lines by bytes without breaking letters', () => {
    const title = 'Відпустка '.repeat(20).trim()
    const file = buildCalendar([{ id: 'a', title, start: '2026-01-01', end: '2026-01-01' }])
    for (const line of file.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(file.replaceAll('\r\n ', '')).toContain(`SUMMARY:${title}`)
  })

  it('ends an ongoing trip today', () => {
    expect(tripEvents([trip('2026-01-01', '2026-01-01', { ongoing: true })], '2026-01-09', () => 'x')[0].end).toBe('2026-01-09')
  })
})

describe('PDF file', () => {
  it('points at the right place of every object', () => {
    const page = { jpeg: new Uint8Array([255, 216, 200, 1]), width: 10, height: 10 }
    const text = new TextDecoder('latin1').decode(buildPdf([page, page]))
    const start = Number(text.match(/startxref\n(\d+)/)![1])
    expect(text.slice(start, start + 4)).toBe('xref')
    const offsets = [...text.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]))
    expect(offsets).toHaveLength(8)
    offsets.forEach((offset, i) => expect(text.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true))
    expect(text).toContain('/Count 2 /Kids [3 0 R 6 0 R]')
  })
})
