import React, { useMemo, useState } from 'react'
import { MapPinned, Plus, X } from 'lucide-react'
import type { TripPlace } from '../lib/countries'
import { countryFlag, countryName } from '../lib/countries'
import type { Language, TranslationDictionary } from '../lib/i18n'
import type { Trip } from '../lib/schengen'
import { toDateString } from '../lib/schengen'
import {
  addVisitedMark,
  buildVisited,
  removeVisitedCity,
  removeVisitedCountry,
  visitedStats,
} from '../lib/visited'
import { triggerHaptic } from '../lib/haptics'
import { CountrySelect } from './CountrySelect'

interface VisitedViewProps {
  trips: Trip[]
  marks: TripPlace[] | undefined
  lang: Language
  t: TranslationDictionary
  onChange: (marks: TripPlace[]) => void
}

export const VisitedView: React.FC<VisitedViewProps> = ({ trips, marks, lang, t, onChange }) => {
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')

  const visited = useMemo(
    () =>
      buildVisited(trips, marks, toDateString(new Date()))
        .map((c) => ({ ...c, name: countryName(c.code, lang) }))
        .sort((a, b) => a.name.localeCompare(b.name, lang)),
    [trips, marks, lang]
  )
  const stats = visitedStats(visited)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!country) return
    triggerHaptic('success')
    onChange(addVisitedMark(marks, country, city))
    // Keep the country while cities are being added one after another
    if (!city.trim()) setCountry('')
    setCity('')
  }

  const remove = (next: TripPlace[]) => {
    triggerHaptic('light')
    onChange(next)
  }

  return (
    <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl backdrop-blur-sm">
      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 mb-4">
        <MapPinned className="w-4 h-4 text-blue-400" />
        {t.tabVisited}
      </h3>

      <dl className="grid grid-cols-3 gap-2 mb-5">
        {[
          [String(stats.total), t.visitedCountriesLabel],
          [`${stats.worldPercent}%`, t.visitedWorldLabel],
          [`${stats.schengen}/${stats.schengenTotal}`, t.visitedSchengenLabel],
        ].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end min-w-0">
            <dt className="text-xs text-slate-400 leading-tight">{label}</dt>
            <dd className="text-2xl font-bold text-white tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <form onSubmit={handleAdd} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <CountrySelect value={country} lang={lang} t={t} schengenOnly={false} onChange={setCountry} />
          <input
            type="text"
            maxLength={60}
            disabled={!country}
            placeholder={t.cityPlaceholder}
            aria-label={t.cityPlaceholder}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full min-w-0 h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-base sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={!country}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 rounded-xl active:scale-95 transition-all min-h-[44px] disabled:opacity-40 disabled:active:scale-100"
        >
          <Plus className="w-4 h-4" />
          {t.visitedAddBtn}
        </button>
      </form>

      {visited.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">{t.visitedEmpty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-800">
          {visited.map((c) => (
            <li key={c.code} className="py-2 flex items-start gap-2">
              <div className="flex-1 min-w-0 py-1.5">
                <p className="text-sm font-semibold text-slate-100 break-words">
                  {countryFlag(c.code)} {c.name}
                  {c.fromTrips && (
                    <span className="ml-2 text-[11px] font-normal text-slate-400">{t.visitedFromTrips}</span>
                  )}
                </p>
                {c.cities.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5 mt-1.5">
                    {c.cities.map((item) => (
                      <li
                        key={item.name}
                        className="inline-flex items-center max-w-full rounded-lg bg-slate-800 text-xs text-slate-200 min-h-[32px] pl-2.5"
                      >
                        <span className={`truncate ${item.manual ? '' : 'pr-2.5'}`}>{item.name}</span>
                        {item.manual && (
                          <button
                            type="button"
                            onClick={() => remove(removeVisitedCity(marks, c.code, item.name))}
                            aria-label={`${t.removePlaceBtn}: ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-400 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {c.manual && !c.fromTrips && (
                <button
                  type="button"
                  onClick={() => remove(removeVisitedCountry(marks, c.code))}
                  aria-label={`${t.removePlaceBtn}: ${c.name}`}
                  title={t.removePlaceBtn}
                  className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed mt-4">{t.visitedHint}</p>
    </section>
  )
}
