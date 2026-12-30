import React, { useState, useEffect, useMemo } from 'react'
import { AlertCircle, AlertTriangle, Check, Clock, Home, MapPin, Plane, Plus, RefreshCw, X } from 'lucide-react'
import type { Trip } from '../lib/schengen'
import type { Language, TranslationDictionary } from '../lib/i18n'
import { getTripDuration, simulateTrip } from '../lib/schengen'
import { triggerHaptic } from '../lib/haptics'
import type { TripPlace } from '../lib/countries'
import { MAX_TRIP_PLACES, SCHENGEN_CODES, awayPlaces, formatPlaces, sanitizePlaces } from '../lib/countries'
import { CountrySelect } from './CountrySelect'

const EMPTY_PLACE: TripPlace = { country: '', city: '' }

interface TripModalProps {
  isOpen: boolean
  initialTrip?: Trip | null
  existingTrips: Trip[]
  lang: Language
  t: TranslationDictionary
  isResidentMode?: boolean
  countryName?: string
  home?: TripPlace
  onClose: () => void
  /** `home` is passed only when it was changed in the form */
  onSave: (trip: Trip, home?: TripPlace | null) => void
}

export const TripModal: React.FC<TripModalProps> = ({
  isOpen,
  initialTrip,
  existingTrips,
  lang,
  t,
  isResidentMode = false,
  countryName = 'Spain',
  home,
  onClose,
  onSave,
}) => {
  const [entryDate, setEntryDate] = useState('')
  const [exitDate, setExitDate] = useState('')
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [places, setPlaces] = useState<TripPlace[]>([EMPTY_PLACE])
  const [homeDraft, setHomeDraft] = useState<TripPlace>(home ?? EMPTY_PLACE)
  const [isHomeOpen, setIsHomeOpen] = useState(!home)
  const [isPlanned, setIsPlanned] = useState(false)
  const [isOngoing, setIsOngoing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavedSuccess, setIsSavedSuccess] = useState(false)

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), [])

  useEffect(() => {
    if (initialTrip) {
      setEntryDate(initialTrip.entryDate)
      setExitDate(initialTrip.exitDate)
      setTitle(initialTrip.title || '')
      setNotes(initialTrip.notes || '')
      const saved = awayPlaces(initialTrip.places, home)
      setPlaces(saved.length ? saved : [EMPTY_PLACE])
      setIsPlanned(Boolean(initialTrip.isPlanned))
      setIsOngoing(Boolean(initialTrip.ongoing))
    } else {
      const today = new Date().toISOString().slice(0, 10)
      setEntryDate(today)
      setExitDate(today)
      setTitle('')
      setNotes('')
      setPlaces([EMPTY_PLACE])
      setIsPlanned(false)
      setIsOngoing(false)
    }
    setError(null)
    setIsSaving(false)
    setIsSavedSuccess(false)
  }, [initialTrip, isOpen])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Live simulation & calculation memoization (zero UI freeze)
  const effectiveExit = isOngoing ? (entryDate > todayStr ? entryDate : todayStr) : exitDate
  const isDateOrderValid = Boolean(entryDate && (isOngoing || (exitDate && entryDate <= exitDate)))
  const duration = useMemo(() => {
    return isDateOrderValid ? getTripDuration(entryDate, effectiveExit, isOngoing) : 0
  }, [isDateOrderValid, entryDate, effectiveExit, isOngoing])

  const simulation = useMemo(() => {
    return !isResidentMode && isDateOrderValid
      ? simulateTrip(existingTrips, entryDate, effectiveExit, initialTrip?.id)
      : null
  }, [isResidentMode, isDateOrderValid, existingTrips, entryDate, effectiveExit, initialTrip?.id])

  if (!isOpen) return null

  const updatePlace = (index: number, changes: Partial<TripPlace>) =>
    setPlaces((prev) => prev.map((p, i) => (i === index ? { ...p, ...changes } : p)))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!entryDate || (!isOngoing && !exitDate)) {
      setError(t.errSelectDates)
      return
    }

    if (!isOngoing && exitDate < entryDate) {
      setError(t.errExitBeforeEntry)
      return
    }

    setIsSaving(true)
    triggerHaptic('medium')

    const trip: Trip = {
      id: initialTrip?.id || `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      entryDate,
      exitDate: effectiveExit,
      title: title.trim() || undefined,
      notes: notes.trim() || undefined,
      places: sanitizePlaces(places),
      isPlanned: isOngoing ? false : isPlanned,
      ongoing: isOngoing,
    }

    // Micro-delay gives the user immediate visual confirmation of the save action
    setTimeout(() => {
      setIsSaving(false)
      setIsSavedSuccess(true)
      triggerHaptic('success')
      setTimeout(() => {
        const nextHome = sanitizePlaces([homeDraft])?.[0]
        const homeChanged = !isResidentMode && (nextHome?.country !== home?.country || nextHome?.city !== home?.city)
        onSave(trip, homeChanged ? (nextHome ?? null) : undefined)
        setIsSavedSuccess(false)
      }, 250)
    }, 200)
  }

  const modalHeading = isResidentMode
    ? initialTrip
      ? t.abroadTripEditModalTitle
      : t.abroadTripModalTitle
    : initialTrip
    ? t.modalEditTripTitle
    : t.modalNewTripTitle

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      {/* Backdrop overlay for outside tap dismissal */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Modal Card */}
      <div className="relative z-10 w-full sm:max-w-lg bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[85dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-slide-up sm:animate-fade-in">
        {/* Mobile Pull Bar Grabber */}
        <div className="w-10 h-1.5 bg-slate-700/80 rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`p-2 rounded-xl shrink-0 ${isResidentMode ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
              <Plane className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                {modalHeading}
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {isResidentMode
                  ? lang === 'uk'
                    ? `Виїзд за межі країни проживання (${countryName})`
                    : lang === 'de'
                    ? `Auslandsaufenthalt außerhalb von ${countryName}`
                    : lang === 'fr'
                    ? `Absence hors de ${countryName}`
                    : lang === 'pl'
                    ? `Wyjazd poza ${countryName}`
                    : `Absence outside home country (${countryName})`
                  : 'Schengen Area stay duration'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors shrink-0 ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="trip-modal-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 overscroll-contain">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Dates row: side-by-side (2 columns) on all screens */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center min-h-[20px] truncate">
                {isResidentMode
                  ? lang === 'uk'
                    ? 'Дата виїзду'
                    : lang === 'de'
                    ? 'Abreisedatum'
                    : lang === 'fr'
                    ? 'Date de départ'
                    : lang === 'pl'
                    ? 'Data wyjazdu'
                    : 'Departure Date'
                  : t.entryDateLabel}
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full min-w-0 max-w-full block h-11 bg-slate-950 border border-slate-700 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center min-h-[20px] truncate">
                {isResidentMode
                  ? lang === 'uk'
                    ? 'Дата повернення'
                    : lang === 'de'
                    ? 'Rückreisedatum'
                    : lang === 'fr'
                    ? 'Date de retour'
                    : lang === 'pl'
                    ? 'Data powrotu'
                    : 'Return Date'
                  : t.exitDateLabel}
                {isOngoing && (
                  <span className="text-[10px] text-emerald-400 ml-1.5 font-normal shrink-0">
                    ({t.ongoingTripBadge})
                  </span>
                )}
              </label>
              {isOngoing ? (
                <div className="w-full min-w-0 max-w-full flex items-center justify-between h-11 bg-emerald-950/20 border border-emerald-500/30 rounded-xl px-2.5 sm:px-3 text-xs text-emerald-300">
                  <span className="truncate">{todayStr}</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                    Live
                  </span>
                </div>
              ) : (
                <input
                  type="date"
                  required
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  className="w-full min-w-0 max-w-full block h-11 bg-slate-950 border border-slate-700 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
                />
              )}
            </div>
          </div>

          {/* Duration Badge & Live Warning */}
          {duration > 0 && (
            <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-center justify-between text-xs animate-fade-in transition-all">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                {isResidentMode
                  ? lang === 'uk'
                    ? 'Термін відсутності:'
                    : lang === 'de'
                    ? 'Abwesenheitsdauer:'
                    : lang === 'fr'
                    ? 'Durée de l\'absence :'
                    : lang === 'pl'
                    ? 'Czas nieobecności:'
                    : 'Absence duration:'
                  : lang === 'uk'
                  ? 'Тривалість перебування:'
                  : 'Stay duration:'}
              </span>
              <span className="font-bold text-slate-100 flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300">
                <Check className="w-3 h-3 text-emerald-400" />
                {isResidentMode ? t.abroadDuration(duration) : t.durationDays(duration)}
              </span>
            </div>
          )}

          {/* EU Resident Mode: Alert if single trip exceeds 6 continuous months (> 183 days) */}
          {isResidentMode && duration > 183 && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 animate-fade-in space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lang === 'uk'
                    ? 'Увага: виїзд триває понад 6 місяців (183 днів)!'
                    : lang === 'de'
                    ? 'Achtung: Einzelabwesenheit überschreitet 6 Monate (183 Tage)!'
                    : lang === 'fr'
                    ? 'Attention : le séjour dépasse 6 mois consécutifs (183 jours) !'
                    : lang === 'pl'
                    ? 'Uwaga: wyjazd trwa dłużej niż 6 miesięcy (183 dni)!'
                    : 'Warning: Single absence exceeds 6 continuous months (183 days)!'}
                </span>
              </div>
              <p className="text-[11px] text-amber-300/80 leading-relaxed">
                {lang === 'uk'
                  ? 'Безперервна відсутність понад 6 місяців поспіль може поставити під загрозу статус ПМП ЄС (Директива 2003/109/EC) або національну посвідку на проживання.'
                  : 'Continuous absence exceeding 6 consecutive months can jeopardize EU long-term residency status (Directive 2003/109/EC).'}
              </p>
            </div>
          )}

          {/* Overstay Warning in Schengen mode */}
          {simulation && !simulation.isValid && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 animate-fade-in">
              <p className="font-bold">{t.overstayAlert}</p>
              {simulation.firstViolationDate && (
                <p className="mt-0.5 text-rose-300">
                  {t.overstayStartsFrom(simulation.firstViolationDate)}
                </p>
              )}
            </div>
          )}

          {/* Home: chosen once per profile. In resident mode it is the residence country */}
          {!isResidentMode && (
            <fieldset className="min-w-0 p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
              <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0">
                <Home className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="font-semibold shrink-0">{t.homeLabel}</span>
                {!isHomeOpen && home && (
                  <>
                    <span className="min-w-0 truncate text-slate-100">{formatPlaces([home], lang)}</span>
                    <button
                      type="button"
                      onClick={() => setIsHomeOpen(true)}
                      className="ml-auto -my-2 min-h-[44px] px-2 font-semibold text-blue-400 hover:text-blue-300 shrink-0"
                    >
                      {t.homeChange}
                    </button>
                  </>
                )}
              </div>
              {isHomeOpen && (
                <>
                  <p className="text-xs text-slate-400 mt-1 mb-2">{t.homePrompt}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <CountrySelect
                      value={homeDraft.country}
                      lang={lang}
                      t={t}
                      schengenOnly={false}
                      onChange={(country) => setHomeDraft({ country, city: '' })}
                    />
                    <input
                      type="text"
                      maxLength={60}
                      disabled={!homeDraft.country}
                      placeholder={t.cityPlaceholder}
                      aria-label={`${t.homeLabel}: ${t.cityPlaceholder}`}
                      value={homeDraft.city || ''}
                      onChange={(e) => setHomeDraft((prev) => ({ ...prev, city: e.target.value }))}
                      className="w-full min-w-0 h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-base sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                    />
                  </div>
                  {SCHENGEN_CODES.includes(homeDraft.country) && (
                    <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{t.homeHint}</p>
                  )}
                </>
              )}
            </fieldset>
          )}

          {/* Countries & cities */}
          <fieldset className="min-w-0" data-places>
            <legend className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              {t.placesLabel}
            </legend>
            <div className="space-y-2">
              {places.map((place, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 grid grid-cols-2 gap-2">
                    <CountrySelect
                      value={place.country}
                      lang={lang}
                      t={t}
                      schengenOnly={!isResidentMode}
                      excludeCode={isResidentMode ? home?.country : homeDraft.country || undefined}
                      onChange={(country) => updatePlace(index, { country })}
                    />
                    <input
                      type="text"
                      maxLength={60}
                      disabled={!place.country}
                      placeholder={t.cityPlaceholder}
                      aria-label={t.cityPlaceholder}
                      value={place.city || ''}
                      onChange={(e) => updatePlace(index, { city: e.target.value })}
                      className="w-full min-w-0 h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-base sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                    />
                  </div>
                  {places.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPlaces((prev) => prev.filter((_, i) => i !== index))}
                      aria-label={t.removePlaceBtn}
                      title={t.removePlaceBtn}
                      className="w-9 h-11 flex items-center justify-center text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {places.length < MAX_TRIP_PLACES && places[places.length - 1].country && (
              <button
                type="button"
                onClick={() => setPlaces((prev) => [...prev, { country: prev[prev.length - 1].country, city: '' }])}
                className="mt-1 min-h-[44px] flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addPlaceBtn}
              </button>
            )}
          </fieldset>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {t.titleLabel}
            </label>
            <input
              type="text"
              placeholder={
                isResidentMode
                  ? lang === 'uk'
                    ? 'Наприклад: Німеччина (Берлін), Відпустка в Римі'
                    : 'e.g. Germany visit, Vacation in Italy'
                  : t.titlePlaceholder
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-base sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {t.notesLabel}
            </label>
            <textarea
              rows={2}
              placeholder={t.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-base sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors resize-none"
            />
          </div>

          {/* Ongoing live trip checkbox */}
          <label className="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-800 hover:border-emerald-500/40 rounded-xl cursor-pointer hover:bg-slate-800/40 transition-colors">
            <input
              type="checkbox"
              checked={isOngoing}
              onChange={(e) => {
                setIsOngoing(e.target.checked)
                if (e.target.checked) setIsPlanned(false)
              }}
              className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400 border-slate-700 bg-slate-900 mt-0.5"
            />
            <div className="text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <span className={`inline-block w-2 h-2 rounded-full ${isOngoing ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                {t.ongoingCheckboxTitle}
              </span>
              <span className="text-slate-400 text-[11px] block mt-0.5">
                {t.ongoingCheckboxSubtitle}
              </span>
            </div>
          </label>

          {/* Planned trip checkbox (only when not ongoing) */}
          {!isOngoing && (
            <label className="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-800 rounded-xl cursor-pointer hover:bg-slate-800/40 transition-colors">
              <input
                type="checkbox"
                checked={isPlanned}
                onChange={(e) => setIsPlanned(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-700 bg-slate-900 mt-0.5"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-200 block">
                  {t.plannedCheckboxTitle}
                </span>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  {isResidentMode
                    ? lang === 'uk'
                      ? 'Дозволяє змоделювати вплив виїзду на 183 дні податкового резидентства'
                      : 'Forecasts impact on 183-day tax residency without affecting historical records'
                    : t.plannedCheckboxSubtitle}
                </span>
              </div>
            </label>
          )}

        </form>

        {/* Sticky Action Footer with Safe-Bottom Clearance */}
        <div className="shrink-0 p-4 sm:p-5 border-t border-slate-800/80 bg-slate-900/95 backdrop-blur-md pb-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+0.75rem))] flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving || isSavedSuccess}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 active:scale-95 transition-all min-h-[44px] disabled:opacity-50 cursor-pointer"
          >
            {t.cancelBtn}
          </button>
          <button
            type="submit"
            form="trip-modal-form"
            disabled={isSaving || isSavedSuccess}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-lg transition-all min-h-[44px] cursor-pointer ${
              isSavedSuccess
                ? 'bg-emerald-600 shadow-emerald-600/30'
                : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/30 active:scale-95'
            } disabled:opacity-90`}
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                <span>
                  {lang === 'uk'
                    ? 'Збереження...'
                    : lang === 'de'
                    ? 'Speichern...'
                    : lang === 'fr'
                    ? 'Enregistrement...'
                    : lang === 'pl'
                    ? 'Zapisywanie...'
                    : 'Saving...'}
                </span>
              </>
            ) : isSavedSuccess ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>
                  {lang === 'uk'
                    ? 'Збережено!'
                    : lang === 'de'
                    ? 'Gespeichert!'
                    : lang === 'fr'
                    ? 'Enregistré !'
                    : lang === 'pl'
                    ? 'Zapisano!'
                    : 'Saved!'}
                </span>
              </>
            ) : (
              <span>{t.saveBtn}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
