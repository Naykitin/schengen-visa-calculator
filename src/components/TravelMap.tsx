import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapPin, Minus, Pause, Play, Plus, Share2, X } from 'lucide-react'
import type { TripPlace } from '../lib/countries'
import { SCHENGEN_CODES, awayPlaces, countryName, formatPlaces, isCountryCode, suggestHome } from '../lib/countries'
import type { Language, TranslationDictionary } from '../lib/i18n'
import type { Trip } from '../lib/schengen'
import { toDateString } from '../lib/schengen'
import { addVisitedMark, buildVisited, removeVisitedCountry, visitedStats } from '../lib/visited'
import { triggerHaptic } from '../lib/haptics'
import type { CountryKind, MapData, MapView } from '../globe/data'
import { buildKinds, buildRing, buildStops, detectPlaces, loadMapData } from '../globe/data'
import type { GlobeHandle } from '../globe/scene'
import { FlatMap } from '../globe/FlatMap'
import { MapShare } from './MapShare'

type MapMode = '3d' | '2d'
const MODE_KEY = 'naymad_map_mode'
const HOME_DECLINED_KEY = 'naymad_home_declined'

const loadEngine = () => import('../globe/scene')

function initialMode(): MapMode {
  const saved = localStorage.getItem(MODE_KEY)
  if (saved === '2d' || saved === '3d') return saved
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return (device.deviceMemory ?? 8) <= 2 || device.connection?.saveData ? '2d' : '3d'
}

const LEGEND_COLOR: Record<CountryKind, string> = {
  current: 'bg-[#5cdf8c]',
  visited: 'bg-[#ff5b3d]',
  planned: 'bg-[#8fd8f5]',
  home: 'bg-[#eef6f1]',
}

interface TravelMapProps {
  view: MapView
  onChangeView: (view: MapView) => void
  profileId: string
  trips: Trip[]
  marks: TripPlace[] | undefined
  referenceDate: string
  isResident: boolean
  home?: TripPlace
  onSetHome: (home: TripPlace) => void
  onEditHome: () => void
  lang: Language
  t: TranslationDictionary
  onChangeMarks: (marks: TripPlace[]) => void
  onRingVisible: (visible: boolean) => void
  onFillPlaces: (places: Record<string, TripPlace[]>) => void
}

export const TravelMap: React.FC<TravelMapProps> = ({
  view,
  onChangeView,
  profileId,
  trips,
  marks,
  referenceDate,
  isResident,
  home,
  onSetHome,
  onEditHome,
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
  const homeCountry = home?.country
  const homeKey = JSON.stringify(home)
  // A new object with the same content must not rebuild the route
  const stableHome = useMemo(() => home, [homeKey])

  useEffect(() => {
    let active = true
    // Together with the data, not after it
    if (mode === '3d') loadEngine().catch(() => {})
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
    loadEngine()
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

  const tripKinds = useMemo(() => buildKinds('trips', trips, marks, today, homeCountry), [trips, marks, today, homeCountry])
  const visitedKinds = useMemo(() => buildKinds('visited', trips, marks, today, homeCountry), [trips, marks, today, homeCountry])
  const kinds = view === 'trips' ? tripKinds : visitedKinds
  const stops = useMemo(
    () => (data && view === 'trips' ? buildStops(trips, data, today, lang, stableHome) : []),
    [data, view, trips, today, lang, stableHome]
  )
  // Compared by content, so that editing a note does not restart the flight
  const stopsKey = JSON.stringify(stops)
  const stableStops = useMemo(() => stops, [stopsKey])
  const ring = useMemo(() => (isResident || view !== 'trips' ? null : buildRing(trips, referenceDate)),
    [trips, referenceDate, isResident, view])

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
    if (!tripKinds[added[0]]) onChangeView('visited')
    focusCountry(added[0])
  }, [visitedCodes, profileId, focusCountry, tripKinds, onChangeView])

  const kindLabel: Record<CountryKind, string> = {
    current: t.mapNow,
    visited: t.mapVisited,
    planned: t.plannedBadge,
    home: t.mapHome,
  }
  const legend = (Object.keys(LEGEND_COLOR) as CountryKind[]).filter((kind) => Object.values(kinds).includes(kind))
  const stats = visitedStats(buildVisited(trips, marks, today))
  const status = (code: string) => {
    const kind = tripKinds[code] ?? visitedKinds[code]
    return kind ? kindLabel[kind] : ''
  }
  const isMarked = Boolean(selected && marks?.some((m) => m.country === selected))
  const isFromTrips = Boolean(
    selected && buildVisited(trips, undefined, today).some((c) => c.code === selected)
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
            .map((trip) => ({ id: trip.id, title: trip.title, places: awayPlaces(detectPlaces(trip.title ?? '', data.cities, !isResident), stableHome) }))
            .filter((item) => item.places.length > 0)
        : [],
    [data, trips, isResident, stableHome]
  )
  const [isDetectOpen, setIsDetectOpen] = useState(false)
  const [isSharing, setIsSharing] = useState(false)

  const [declinedHome, setDeclinedHome] = useState(() => localStorage.getItem(`${HOME_DECLINED_KEY}_${profileId}`) === '1')
  useEffect(() => setDeclinedHome(localStorage.getItem(`${HOME_DECLINED_KEY}_${profileId}`) === '1'), [profileId])
  const homeIdea = useMemo(() => {
    if (home || isResident || declinedHome) return null
    const byTrip = new Map(detected.map((item) => [item.id, item.places]))
    return suggestHome(trips.map((trip) => (trip.places?.length ? trip.places : byTrip.get(trip.id))))
  }, [home, isResident, declinedHome, detected, trips])
  const declineHome = () => {
    localStorage.setItem(`${HOME_DECLINED_KEY}_${profileId}`, '1')
    setDeclinedHome(true)
  }

  const handleFillPlaces = () => {
    triggerHaptic('success')
    setIsDetectOpen(false)
    onFillPlaces(Object.fromEntries(detected.map((item) => [item.id, item.places])))
  }

  const iconButton =
    'w-11 h-11 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-700/70 active:scale-95 transition-all shrink-0'
  const hasRoute = stableStops.length > 1

  return (
    <>
    <section aria-label={t.mapLabel} className="relative w-full h-full overflow-hidden">
      {data && mode === '3d' && (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t.mapLabel}
          className="absolute inset-0 w-full h-full rounded-3xl touch-pan-y cursor-grab active:cursor-grabbing"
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
          onMove={(factor, focus) =>
            setFlatView((current) => ({ zoom: Math.max(0.4, Math.min(6, current.zoom * factor)), focus }))
          }
        />
      )}
      <div ref={labelsRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" />

      <div className="map-top absolute inset-x-2 top-0 flex flex-col items-center gap-1.5 pointer-events-none">
        <div role="group" aria-label={t.mapViewLabel} className="pointer-events-auto flex p-1 bg-slate-900/90 border border-slate-800 rounded-2xl">
          {(['trips', 'visited'] as const).map((key) => (
            <button
              key={key}
              onClick={() => {
                triggerHaptic('light')
                onChangeView(key)
              }}
              aria-pressed={view === key}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all ${
                view === key ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {key === 'trips' ? t.tabTrips : `${t.tabVisited} (${stats.total})`}
            </button>
          ))}
        </div>
        <ul className="flex flex-wrap justify-center gap-x-3 text-[11px] leading-tight text-slate-200 bg-slate-950/80 rounded-lg px-2.5 py-1 empty:hidden">
          {legend.map((kind) => (
            <li key={kind} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${LEGEND_COLOR[kind]}`} />
              {kindLabel[kind]}
            </li>
          ))}
          {hasRing && (
            <li className="flex items-center gap-1.5">
              <span className="flex gap-0.5" aria-hidden="true">
                <i className="w-0.5 h-2.5 bg-[#ff5b3d]" />
                <i className="w-0.5 h-2.5 bg-[#ff5b3d]" />
                <i className="w-0.5 h-2.5 bg-[#ff5b3d]" />
              </span>
              {t.mapRingLegend}
            </li>
          )}
        </ul>
      </div>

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
        <div className="map-bottom absolute inset-x-2 bottom-2 flex flex-col items-center gap-2 pointer-events-none">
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
              {visitedKinds[selected] !== 'home' && !isFromTrips && (
                <button
                  onClick={handleToggleMark}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold active:scale-95 transition-all ${
                    isMarked ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {isMarked ? t.mapUnmark : t.visitedAddBtn}
                </button>
              )}
              {visitedKinds[selected] === 'home' && (
                <button
                  onClick={onEditHome}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 transition-all"
                >
                  {t.homeChange}
                </button>
              )}
              <button onClick={() => setSelected(null)} aria-label={t.mapClose} className={iconButton}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {view === 'trips' && homeIdea && !selected && (
            <div className="pointer-events-auto w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-3 shadow-xl">
              <p className="text-sm font-bold text-white break-words">{formatPlaces([homeIdea], lang)}</p>
              <p className="text-xs text-slate-300 mt-0.5 mb-2">{t.homeSuggest}</p>
              {SCHENGEN_CODES.includes(homeIdea.country) && (
                <p className="text-[11px] text-slate-400 leading-snug mb-2">{t.homeHint}</p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={declineHome}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  {t.homeSuggestNo}
                </button>
                <button
                  onClick={() => {
                    triggerHaptic('success')
                    onSetHome(homeIdea)
                  }}
                  className="min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
                >
                  {t.homeSuggestYes}
                </button>
              </div>
            </div>
          )}
          {view === 'trips' && !homeIdea && detected.length > 0 && !selected && !isDetectOpen && (
            <button
              onClick={() => setIsDetectOpen(true)}
              className="pointer-events-auto max-w-full min-h-[44px] flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 rounded-2xl shadow-xl active:scale-95 transition-all"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              {t.mapDetectPrompt} ({detected.length})
            </button>
          )}
          {view === 'trips' && !homeIdea && detected.length > 0 && isDetectOpen && (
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
            {view === 'trips' && stableStops.length === 0 && detected.length === 0 && (
              <span className="text-xs text-slate-400 px-3 leading-tight">{t.mapNoRoute}</span>
            )}
            {view === 'visited' && (
              <span className="text-xs text-slate-200 px-3 leading-tight">
                {stats.worldPercent}% {t.visitedWorldLabel}, {t.visitedSchengenLabel} {stats.schengen}/{stats.schengenTotal}
              </span>
            )}
            {stats.total > 0 && view === 'visited' && (
              <button onClick={() => setIsSharing(true)} aria-label={t.shareMapBtn} title={t.shareMapBtn} className={iconButton}>
                <Share2 className="w-4 h-4" />
              </button>
            )}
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
    {isSharing && data && (
      <MapShare world={data.world} kinds={visitedKinds} stats={stats} t={t} onClose={() => setIsSharing(false)} />
    )}
    </>
  )
}
