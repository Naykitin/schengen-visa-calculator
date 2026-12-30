/**
 * Input sanitization and data validation helper
 * Protects against XSS, Prototype Pollution, and malformed inputs
 */

const ENTITIES: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
}

/**
 * Restores text that older versions HTML-escaped on every backup import ("L&#39;Aquila", or
 * "L&amp;#39;Aquila" after a second import)
 */
export function decodeEntities(text: string): string {
  let current = text
  for (let i = 0; i < 10; i++) {
    const next = current.replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity])
    if (next === current) break
    current = next
  }
  return current
}

/**
 * Strips HTML tags and control characters from user-provided strings. The result is plain text, not
 * HTML: React escapes it on render, so escaping here would show entities to the user.
 */
export function sanitizeString(input: unknown, maxLength: number = 200): string {
  if (typeof input !== 'string') return ''

  return decodeEntities(input)
    .replace(/<\/?[a-z!][^>]*>/gi, '') // HTML tags, but not "a < b"
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '') // control characters except tab and newline
    .trim()
    .slice(0, maxLength)
}

/**
 * Validates ISO date string format (YYYY-MM-DD) with calendar boundary checks
 */
export function isValidDateString(dateStr: unknown): boolean {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false
  }

  const [y, m, d] = dateStr.split('-').map(Number)
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return false
  }

  const date = new Date(y, m - 1, d)
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  )
}

/**
 * Prototype pollution safe JSON parser
 */
export function safeJsonParse<T = any>(jsonString: string): T {
  return JSON.parse(jsonString, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined // Drop prototype poisoning attempts
    }
    return value
  })
}
