import React, { useEffect, useRef, useState } from 'react'
import { Home } from 'lucide-react'
import type { TripPlace } from '../lib/countries'
import { SCHENGEN_CODES, sanitizePlaces } from '../lib/countries'
import type { Language, TranslationDictionary } from '../lib/i18n'
import { CountrySelect } from './CountrySelect'

interface HomeEditorProps {
  home: TripPlace | undefined
  lang: Language
  t: TranslationDictionary
  onChange: (home: TripPlace | undefined) => void
}

/** Where trips start from. The country is saved at once, the city when typing is finished */
export const HomeEditor: React.FC<HomeEditorProps> = ({ home, lang, t, onChange }) => {
  const [city, setCity] = useState(home?.city ?? '')
  useEffect(() => setCity(home?.city ?? ''), [home?.country, home?.city])

  const saveCity = () => {
    if (!home || city.trim() === (home.city ?? '')) return
    onChange(sanitizePlaces([{ country: home.country, city }])?.[0])
  }
  // Closing the window with Escape removes the field without a blur event
  const saveRef = useRef(saveCity)
  saveRef.current = saveCity
  useEffect(() => () => saveRef.current(), [])

  return (
    <fieldset className="min-w-0">
      <legend className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
        <Home className="w-3.5 h-3.5 text-blue-400 shrink-0" />
        {t.homeLabel}
      </legend>
      <p className="text-xs text-slate-400 mt-1 mb-2">{t.homePrompt}</p>
      <div className="grid grid-cols-2 gap-2">
        <CountrySelect
          value={home?.country ?? ''}
          lang={lang}
          t={t}
          schengenOnly={false}
          onChange={(country) => onChange(country ? { country } : undefined)}
        />
        <input
          type="text"
          maxLength={60}
          disabled={!home}
          placeholder={t.cityPlaceholder}
          aria-label={`${t.homeLabel}: ${t.cityPlaceholder}`}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onBlur={saveCity}
          onKeyDown={(e) => e.key === 'Enter' && saveCity()}
          className="w-full min-w-0 h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-base sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
        />
      </div>
      {home && SCHENGEN_CODES.includes(home.country) && (
        <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{t.homeHint}</p>
      )}
    </fieldset>
  )
}
