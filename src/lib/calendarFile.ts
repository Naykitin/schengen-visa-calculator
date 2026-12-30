import { addDays } from 'date-fns'
import type { Trip } from './schengen'
import { fromDateString, toDateString } from './schengen'

export interface CalendarEvent {
  id: string
  title: string
  start: string // YYYY-MM-DD
  end: string // YYYY-MM-DD, included
  reminders?: number[] // days before the start
}

const compact = (date: string) => date.replaceAll('-', '')
const escapeText = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** Lines may take at most 75 bytes, and a character must not be cut in half */
function fold(line: string): string {
  const encoder = new TextEncoder()
  let result = ''
  let length = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (length + size > 74) {
      result += '\r\n '
      length = 1
    }
    result += char
    length += size
  }
  return result
}

/** iCalendar file with all-day events (RFC 5545) */
export function buildCalendar(events: CalendarEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Naymad//Trips//EN', 'CALSCALE:GREGORIAN']
  for (const event of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.id.replace(/[^\w-]/g, '')}@naymad`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(event.start)}`,
      // The end of an all-day event is the first day after it
      `DTEND;VALUE=DATE:${compact(toDateString(addDays(fromDateString(event.end), 1)))}`,
      `SUMMARY:${escapeText(event.title)}`,
      'TRANSP:TRANSPARENT'
    )
    for (const days of event.reminders ?? []) {
      // Counted from midnight at the start of the event: 9 in the morning, `days` days before
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(event.title)}`, `TRIGGER:-P${days - 1}DT15H`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

export const calendarFile = (events: CalendarEvent[], name: string) =>
  new File([buildCalendar(events)], name, { type: 'text/calendar' })

export function tripEvents(trips: Trip[], today: string, titleOf: (trip: Trip) => string): CalendarEvent[] {
  return trips.map((trip) => ({
    id: trip.id,
    title: titleOf(trip),
    start: trip.entryDate,
    end: trip.ongoing ? (trip.entryDate > today ? trip.entryDate : today) : trip.exitDate,
  }))
}
