import type { Language } from './i18n'

export interface TripPlace {
  country: string // ISO 3166-1 alpha-2, e.g. 'IT'
  city?: string
}

export const MAX_TRIP_PLACES = 10
const MAX_CITY_LENGTH = 60

/** Countries applying the Schengen 90/180 rule. Cyprus and Ireland are EU members outside Schengen. */
export const SCHENGEN_CODES: readonly string[] =
  'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' ')

/** UN member states plus Vatican City, Palestine and Kosovo */
export const WORLD_CODES: readonly string[] = (
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ ' +
  'DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ ' +
  'OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TZ ' +
  'UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'
).split(' ')

const WORLD_SET = new Set(WORLD_CODES)

export function isCountryCode(code: unknown): code is string {
  return typeof code === 'string' && WORLD_SET.has(code)
}

export function countryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return ''
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)))
}

const displayNames = new Map<Language, Intl.DisplayNames>()

export function countryName(code: string, lang: Language): string {
  try {
    let names = displayNames.get(lang)
    if (!names) {
      names = new Intl.DisplayNames([lang], { type: 'region' })
      displayNames.set(lang, names)
    }
    return names.of(code) || code
  } catch {
    return code // malformed code or no Intl.DisplayNames support
  }
}

export function sortCountries(codes: readonly string[], lang: Language): Array<{ code: string; name: string }> {
  return codes
    .map((code) => ({ code, name: countryName(code, lang) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang))
}

/** "🇮🇹 Italy, Rome · 🇫🇷 France" */
export function formatPlaces(places: TripPlace[] | undefined, lang: Language): string {
  if (!Array.isArray(places)) return ''
  return places
    .map((p) => `${countryFlag(p.country)} ${countryName(p.country, lang)}${p.city ? `, ${p.city}` : ''}`.trim())
    .join(' · ')
}

/**
 * Validates places coming from the form or a backup file. Returns undefined when nothing valid is left,
 * so trips without places keep their original shape. City names are kept unescaped (React escapes on
 * render), otherwise "L'Aquila" would turn into "L&#39;Aquila".
 */
export function sanitizePlaces(raw: unknown, limit = MAX_TRIP_PLACES): TripPlace[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const places: TripPlace[] = []
  for (const item of raw) {
    if (places.length >= limit) break
    if (!isCountryCode(item?.country)) continue
    const city =
      typeof item.city === 'string'
        ? item.city.replace(/<[^>]*>/g, '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, MAX_CITY_LENGTH)
        : ''
    places.push(city ? { country: item.country, city } : { country: item.country })
  }
  return places.length > 0 ? places : undefined
}

/**
 * Places of a trip without the way out of home and back: "Spain, Germany" is a trip to Germany for
 * someone living in Spain. A trip inside the home country keeps its places.
 */
export function awayPlaces(places: TripPlace[] | undefined, home: TripPlace | undefined): TripPlace[] {
  if (!Array.isArray(places)) return []
  if (!home) return places
  const isAway = (place: TripPlace) => place.country !== home.country
  const first = places.findIndex(isAway)
  if (first < 0) return places
  return places.slice(first, places.length - [...places].reverse().findIndex(isAway))
}

/** Country that most trips start from, offered as home. Needs at least two trips that lead elsewhere */
export function suggestHome(trips: Array<TripPlace[] | undefined>): TripPlace | null {
  const starts = trips.filter((p): p is TripPlace[] => Boolean(p && p.some((q) => q.country !== p[0].country))).map((p) => p[0])
  const count = (test: (p: TripPlace) => boolean) => starts.filter(test).length
  const best = [...starts].sort((a, b) => count((p) => p.country === b.country) - count((p) => p.country === a.country))[0]
  if (!best || count((p) => p.country === best.country) < Math.max(2, starts.length * 0.6)) return null
  const cities = starts.filter((p) => p.country === best.country && p.city)
  const city = cities.sort((a, b) => count((p) => p.city === b.city) - count((p) => p.city === a.city))[0]?.city
  return city ? { country: best.country, city } : { country: best.country }
}
