import React, { useMemo } from 'react'
import type { Language, TranslationDictionary } from '../lib/i18n'
import { SCHENGEN_CODES, WORLD_CODES, countryFlag, countryName, sortCountries } from '../lib/countries'

interface CountrySelectProps {
  value: string
  lang: Language
  t: TranslationDictionary
  /** In visitor mode every trip day counts towards 90/180, so only Schengen countries are offered */
  schengenOnly: boolean
  excludeCode?: string
  className?: string
  onChange: (code: string) => void
}

export const CountrySelect: React.FC<CountrySelectProps> = ({
  value,
  lang,
  t,
  schengenOnly,
  excludeCode,
  className = '',
  onChange,
}) => {
  const { schengen, other } = useMemo(() => {
    const allowed = (code: string) => code !== excludeCode
    return {
      schengen: sortCountries(SCHENGEN_CODES.filter(allowed), lang),
      other: schengenOnly
        ? []
        : sortCountries(WORLD_CODES.filter((c) => allowed(c) && !SCHENGEN_CODES.includes(c)), lang),
    }
  }, [lang, schengenOnly, excludeCode])

  // A trip saved in another profile mode may hold a country outside the current list: keep it selectable
  const isListed = !value || schengen.some((c) => c.code === value) || other.some((c) => c.code === value)

  const renderOption = (code: string, name: string) => (
    <option key={code} value={code}>
      {countryFlag(code)} {name}
    </option>
  )

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={t.destinationCountryLabel}
      className={`w-full min-w-0 h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-base sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer ${className}`}
    >
      <option value="">{t.countryNotSelected}</option>
      {!isListed && renderOption(value, countryName(value, lang))}
      {schengenOnly ? (
        schengen.map((c) => renderOption(c.code, c.name))
      ) : (
        <>
          <optgroup label={t.schengenCountriesGroup}>{schengen.map((c) => renderOption(c.code, c.name))}</optgroup>
          <optgroup label={t.otherCountriesGroup}>{other.map((c) => renderOption(c.code, c.name))}</optgroup>
        </>
      )}
    </select>
  )
}
