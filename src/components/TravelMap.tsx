import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapPin, Minus, Pause, Play, Plus, X } from 'lucide-react'
import type { TripPlace } from '../lib/countries'
import { SCHENGEN_CODES, countryName, formatPlaces, isCountryCode } from '../lib/countries'
import type { Language, TranslationDictionary } from '../lib/i18n'
import type { Trip } from '../lib/schengen'
import { toDateString } from '../lib/schengen'
import { addVisitedMark, buildVisited, removeVisitedCountry } from '../lib/visited'
import { triggerHaptic } from '../lib/haptics'
import type { MapData } from '../globe/data'
import { buildKinds, buildRing, buildStops, detectPlaces, loadMapData } from '../globe/data'
import type { GlobeHandle } from '../globe/scene'
import { FlatMap } from '../globe/FlatMap'

type MapMode = '3d' | '2d'
const MODE_KEY = 'naymad_map_mode'

function initialMode(): MapMode {
  const saved = localStorage.getItem(MODE_KEY)
  if (saved === '2d' || saved === '3d') return saved
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return (device.deviceMemory ?? 8) <= 2 || device.connection?.saveData ? '2d' : '3d'
}

interface TravelMapProps {
  profileId: string
  trips: Trip[]
  marks: TripPlace[] | undefined
  referenceDate: string
  homeCountry?: string // Set in resident mode
  lang: Language
  t: TranslationDictionary
  onChangeMarks: (marks: TripPlace[]) => void
  onRingVisible: (visible: boolean) => void
  onFillPlaces: (places: Record<string, TripPlace[]>) => void
}

export const TravelMap: React.FC<TravelMapProps> = ({
  profileId,
  trips,
  marks,
  referenceDate,
  homeCountry,
  lang,
  t,
  onChangeMarks,
  onRingVisible,
  onFillPlaces,
}) => {
  const [data, setData] = useState<MapData | null>(null)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState<MapMode>(initialMode)
  const [globe, setGlobe] = useState<GlobeHandle | null>(null)
  const [playing, setPlaying] = useState(false)
  const [legText, setLegText] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null)
  const [flatView, setFlatView] = useState<{ zoom: number; focus: { lat: number; lon: number } | null }>({ zoom: 1, focus: null })
  const [stamp, setStamp] = useState<{ code: string; id: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelsRef = useRef<HTMLDivElement>(null)

  const today = toDateString(new Date())
  const isResident = Boolean(homeCountry)

  useEffect(() => {
    let active = true
    loadMapData()
      .then((loaded) => active && setData(loaded))
      .catch((err) => {
        console.warn('Map is unavailable:', err)
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  // The 3D engine is a separate download, skipped entirely in 2D mode
  useEffect(() => {
    if (!data || mode !== '3d') return
    let handle: GlobeHandle | null = null
    let active = true
    const fallBack = (remember: boolean) => {
      if (!active) return
      if (remember) localStorage.setItem(MODE_KEY, '2d')
      setMode('2d')
    }
    import('../globe/scene')
      .then(({ createGlobe }) => {
        if (!active || !canvasRef.current || !labelsRef.current) return
        handle = createGlobe(
          canvasRef.current,
          labelsRef.current,
          data.world,
          matchMedia('(prefers-reduced-motion: reduce)').matches,
          {
            onSelect: (code) => setSelected(isCountryCode(code) ? code : null),
            onHover: (code, x, y) => setHover(code ? { code, x, y } : null),
            onLeg: (from, to) => setLegText(`${from.label} → ${to.label}`),
            onPlaying: setPlaying,
            onFail: (reason) => fallBack(reason === 'slow'),
          }
        )
        setGlobe(handle)
      })
      .catch((err) => {
        console.warn('3D globe is unavailable, showing the flat map:', err)
        fallBack(false)
      })
    return () => {
      active = false
      handle?.dispose()
      setGlobe(null)
      setPlaying(false)
      setHover(null)
    }
  }, [data, mode])

  const kinds = useMemo(() => buildKinds(trips, marks, today, homeCountry), [trips, marks, today, homeCountry])
  const stops = useMemo(
    () => (data ? buildStops(trips, data, today, lang, homeCountry) : []),
    [data, trips, today, lang, homeCountry]
  )
  // Compared by content, so that editing a note does not restart the flight
  const stopsKey = JSON.stringify(stops)
  const stableStops = useMemo(() => stops, [stopsKey])
  const ring = useMemo(() => (isResident ? null : buildRing(trips, referenceDate)), [trips, referenceDate, isResident])

  const hasRing = Boolean(globe && ring)
  useEffect(() => onRingVisible(hasRing), [hasRing, onRingVisible])
  useEffect(() => globe?.setRing(ring), [globe, ring])
  useEffect(() => globe?.setKinds(kinds), [globe, kinds])
  useEffect(() => globe?.setStops(stableStops), [globe, stableStops])

  const focusCountry = useCallback(
    (code: string) => {
      const country = data?.world.c.find((c) => c[0] === code)
      if (!country) return
      globe?.focus(country[1], country[2])
      setFlatView((view) => ({ zoom: Math.max(view.zoom, 1.4), focus: { lat: country[1], lon: country[2] } }))
    },
    [data, globe]
  )

  // Stamp a country as soon as it becomes visited, wherever it was added
  const visitedCodes = useMemo(() => buildVisited(trips, marks, today).map((c) => c.code), [trips, marks, today])
  const previous = useRef({ profileId, codes: visitedCodes })
  useEffect(() => {
    const before = previous.current
    previous.current = { profileId, codes: visitedCodes }
    if (before.profileId !== profileId) {
      setSelected(null)
      return
    }
    const added = visitedCodes.filter((code) => !before.codes.includes(code))
    if (added.length !== 1) return
    setStamp({ code: added[0], id: Date.now() })
    focusCountry(added[0])
  }, [visitedCodes, profileId, focusCountry])

  const status = (code: string) => {
    if (kinds[code] === 'home') return t.mapHome
    if (kinds[code] === 'visited') return t.mapVisited
    if (kinds[code] === 'planned') return t.plannedBadge
    return ''
  }
  const isMarked = Boolean(selected && marks?.some((m) => m.country === selected))
  const isFromTrips = Boolean(
    selected && kinds[selected] === 'visited' && buildVisited(trips, undefined, today).some((c) => c.code === selected)
  )

  const handleToggleMark = () => {
    if (!selected) return
    triggerHaptic(isMarked ? 'light' : 'success')
    onChangeMarks(isMarked ? removeVisitedCountry(marks, selected) : addVisitedMark(marks, selected))
  }

  const zoomBy = (factor: number) => {
    globe?.zoomBy(factor)
    setFlatView((view) => ({ ...view, zoom: Math.max(0.4, Math.min(6, view.zoom * factor)) }))
  }

  const switchMode = () => {
    const next = mode === '3d' ? '2d' : '3d'
    localStorage.setItem(MODE_KEY, next)
    setMode(next)
  }

  // Trips made before places existed often name them in the title
  const detected = useMemo(
    () =>
      data
        ? trips
            .filter((trip) => trip.title && !trip.places?.length)
            .map((trip) => ({ id: trip.id, title: trip.title, places: detectPlaces(trip.title ?? '', data.cities, !isResident) }))
            .filter((item) => item.places.length > 0)
        : [],
    [data, trips, isResident]
  )
  const [isDetectOpen, setIsDetectOpen] = useState(false)

  const handleFillPlaces = () => {
    triggerHaptic('success')
    setIsDetectOpen(false)
    onFillPlaces(Object.fromEntries(detected.map((item) => [item.id, item.places])))
  }

  const iconButton =
    'w-11 h-11 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-700/70 active:scale-95 transition-all shrink-0'
  const hasRoute = stableStops.length > 1

  return (
    <section aria-label={t.mapLabel} className="relative w-full h-full overflow-hidden">
      {data && mode === '3d' && (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t.mapLabel}
          className="absolute inset-0 w-full h-full touch-pan-y cursor-grab active:cursor-grabbing"
        />
      )}
      {data && mode === '2d' && (
        <FlatMap
          world={data.world}
          kinds={kinds}
          stops={stableStops}
          zoom={flatView.zoom}
          focus={flatView.focus}
          label={t.mapLabel}
          onSelect={(code) => setSelected(isCountryCode(code) ? code : null)}
        />
      )}
      <div ref={labelsRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" />

      {(failed || !data || (mode === '3d' && !globe)) && (
        <p className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 pointer-events-none">
          {failed ? t.mapUnavailable : t.mapLoading}
        </p>
      )}

      {hover && !playing && (
        <span
          className="globe-label border border-slate-700"
          style={{ transform: `translate(${hover.x + 14}px, ${hover.y + 14}px)` }}
        >
          {countryName(hover.code, lang)}
        </span>
      )}

      {stamp && (
        <div key={stamp.id} className="globe-stamp" onAnimationEnd={() => setStamp(null)} role="status">
          {countryName(stamp.code, lang)}
          <small>{t.mapVisited}</small>
        </div>
      )}

      {data && (
        <div className="absolute inset-x-2 bottom-2 flex flex-col items-center gap-2 pointer-events-none">
          {selected && (
            <div className="pointer-events-auto max-w-full flex items-center gap-2 bg-slate-900/95 border border-slate-700 rounded-2xl p-2 pl-4 shadow-xl">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white break-words">{countryName(selected, lang)}</p>
                <p className="text-xs text-slate-400">
                  {[SCHENGEN_CODES.includes(selected) ? t.visitedSchengenLabel : t.mapOutsideSchengen, status(selected)]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              {kinds[selected] !== 'home' && !isFromTrips && (
                <button
                  onClick={handleToggleMark}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold active:scale-95 transition-all ${
                    isMarked ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {isMarked ? t.mapUnmark : t.visitedAddBtn}
                </button>
              )}
              <button onClick={() => setSelected(null)} aria-label={t.mapClose} className={iconButton}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {detected.length > 0 && !selected && !isDetectOpen && (
            <button
              onClick={() => setIsDetectOpen(true)}
              className="pointer-events-auto max-w-full min-h-[44px] flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 rounded-2xl shadow-xl active:scale-95 transition-all"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              {t.mapDetectPrompt} ({detected.length})
            </button>
          )}
          {detected.length > 0 && isDetectOpen && (
            <div className="pointer-events-auto w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-3 shadow-xl">
              <p className="text-sm font-bold text-white mb-2">{t.mapDetectTitle}</p>
              <ul className="max-h-40 overflow-y-auto divide-y divide-slate-800 mb-3">
                {detected.map((item) => (
                  <li key={item.id} className="py-1.5">
                    <p className="text-xs text-slate-400 break-words">{item.title}</p>
                    <p className="text-xs font-semibold text-slate-100 break-words">{formatPlaces(item.places, lang)}</p>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setIsDetectOpen(false)}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  {t.mapDetectLater}
                </button>
                <button
                  onClick={handleFillPlaces}
                  className="min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
                >
                  {t.mapDetectApply}
                </button>
              </div>
            </div>
          )}

          <div className="pointer-events-auto max-w-full flex items-center bg-slate-900/90 border border-slate-800 rounded-2xl p-1">
            {hasRoute && mode === '3d' && (
              <>
                <button
                  onClick={() => globe?.setPlaying(!playing)}
                  aria-label={playing ? t.mapPause : t.mapPlay}
                  title={playing ? t.mapPause : t.mapPlay}
                  className={iconButton}
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <span className="text-xs text-slate-200 truncate px-1 min-w-0">{legText}</span>
              </>
            )}
            {!hasRoute && detected.length === 0 && <span className="text-xs text-slate-400 px-3 leading-tight">{t.mapNoRoute}</span>}
            <button onClick={() => zoomBy(1 / 1.3)} aria-label={t.mapZoomOut} className={iconButton}>
              <Minus className="w-4 h-4" />
            </button>
            <button onClick={() => zoomBy(1.3)} aria-label={t.mapZoomIn} className={iconButton}>
              <Plus className="w-4 h-4" />
            </button>
            <button onClick={switchMode} aria-label={t.mapSwitchMode} title={t.mapSwitchMode} className={`${iconButton} text-xs font-bold`}>
              {mode === '3d' ? '2D' : '3D'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
