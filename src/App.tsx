import { useEffect, useState, useRef, useCallback, lazy, Suspense } from 'react'
import {
  CalendarDays,
  Compass,
  ExternalLink,
  ListFilter,
  MapPinned,
  Plus,
} from 'lucide-react'
import { Header } from './components/Header'
import { StatusCard } from './components/StatusCard'
import { TripList } from './components/TripList'
import { PlannerView } from './components/PlannerView'
import { CalendarView } from './components/CalendarView'
import { VisitedView } from './components/VisitedView'
import type { Trip } from './lib/schengen'
import type { TripPlace } from './lib/countries'
import { countryName } from './lib/countries'
import type { MapView } from './globe/data'
import type { Language } from './lib/i18n'
import { getTranslation, initialLanguage, loadLanguage, saveLanguage } from './lib/i18n'
import {
  calculateSchengenSummary,
  toDateString,
} from './lib/schengen'
import type { AppStorageData, Profile, ProfileMode } from './lib/storage'
import {
  loadAppStorage,
  requestPersistentStorage,
  saveAppStorage,
  EU_COUNTRIES,
} from './lib/storage'
import { triggerHaptic } from './lib/haptics'
import { useNetworkStatus } from './lib/useNetworkStatus'
import { useServiceWorker } from './lib/useServiceWorker'
import {
  SyncError,
  deleteCloudData,
  extractSyncKeyFromUrl,
  generateSyncKey,
  loadSyncPreferences,
  saveSyncPreferences,
  syncBaseStore,
  synchronize,
} from './lib/sync'
import type { SyncErrorCode } from './lib/sync'
import { mergeData } from './lib/syncMerge'
import { subDays } from 'date-fns'

// Lazy-loaded modal components for maximum initial load performance (Core Web Vitals)
const TravelMap = lazy(() => import('./components/TravelMap').then((m) => ({ default: m.TravelMap })))
const TripModal = lazy(() => import('./components/TripModal').then((m) => ({ default: m.TripModal })))
const BackupModal = lazy(() => import('./components/BackupModal').then((m) => ({ default: m.BackupModal })))
const ProfileModal = lazy(() => import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal })))
const SyncModal = lazy(() => import('./components/SyncModal').then((m) => ({ default: m.SyncModal })))
const InfoModal = lazy(() => import('./components/InfoModal').then((m) => ({ default: m.InfoModal })))

const INITIAL_STORAGE: AppStorageData = {
  version: '2.1',
  activeProfileId: 'default_profile',
  profiles: [
    {
      id: 'default_profile',
      name: 'My Passport',
      color: 'blue',
      mode: 'schengen',
      country: 'ES',
      taxTargetDays: 183,
      customAbsenceLimit: 182,
      trips: [],
    },
  ],
}

export function App() {
  const [appData, setAppData] = useState<AppStorageData>(INITIAL_STORAGE)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const [isSaveFailing, setIsSaveFailing] = useState(false)
  
  // Internationalization: persistent language choice with browser fallback
  const [lang, setLang] = useState<Language>(initialLanguage)
  const t = getTranslation(lang)

  // Network and Service Worker hooks
  const isOnline = useNetworkStatus()
  const { hasUpdate, reloadApp } = useServiceWorker()

  // Cloudflare Sync state
  const [syncKey, setSyncKey] = useState<string | null>(null)
  const [autoSync, setAutoSync] = useState<boolean>(true)
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null)
  const [isSyncing, setIsSyncing] = useState<boolean>(false)
  const [syncError, setSyncError] = useState<SyncErrorCode | null>(null)
  const [pendingSyncKey, setPendingSyncKey] = useState<string | null>(null)
  const autoSyncTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const appDataRef = useRef(appData)
  appDataRef.current = appData
  const syncRunRef = useRef({ active: false, again: false })
  const lastSyncRunRef = useRef(0)

  // Active view date and state
  const [referenceDate, setReferenceDate] = useState(() => toDateString(new Date()))
  const [activeTab, setActiveTab] = useState<'trips' | 'planner' | 'calendar' | 'visited'>('trips')

  const [isRingVisible, setIsRingVisible] = useState(false)
  const [mapView, setMapView] = useState<MapView>('trips')

  // The map follows the open tab; planner and calendar leave it as is
  useEffect(() => {
    if (activeTab === 'trips' || activeTab === 'visited') setMapView(activeTab)
  }, [activeTab])

  // The floating "+" steps aside while scrolling down, so that it does not cover the content
  const [isAddHidden, setIsAddHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const handleScroll = () => {
      // Ignore the rubber-band bounce past the edges on iOS
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight))
      if (Math.abs(y - last) < 12) return
      setIsAddHidden(y > last && y > 40)
      last = y
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Modals state
  const [isTripModalOpen, setIsTripModalOpen] = useState(false)
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null)
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false)

  // Initialize storage & auto-request persistence & sync preferences
  useEffect(() => {
    async function init() {
      let stored: Awaited<ReturnType<typeof loadAppStorage>>
      try {
        stored = await loadAppStorage(t.myPassport)
      } catch (err) {
        // Saving now would replace trips that are probably still there
        console.error('Storage is unreadable:', err)
        setIsUnreadable(true)
        return
      }
      const prefs = loadSyncPreferences()
      // The device lost its trips but not the sync state: without this they would look deleted by the user
      if (stored.isNew) await syncBaseStore.clear().catch(() => {})

      appDataRef.current = stored.data
      setAppData(stored.data)
      setSyncKey(prefs.syncKey)
      setAutoSync(prefs.autoSync)
      setLastSyncTime(prefs.lastSyncTime)
      setIsLoaded(true)
      requestPersistentStorage().catch(() => {})
      if (prefs.syncKey && prefs.autoSync && navigator.onLine) syncWithCloud(prefs.syncKey)
    }
    init()
  }, [])

  // A pairing link never connects by itself: it may come from someone else
  useEffect(() => {
    if (!isLoaded) return
    const readLink = () => {
      const key = extractSyncKeyFromUrl()
      if (!key) return
      if (key !== loadSyncPreferences().syncKey) setPendingSyncKey(key)
      setIsSyncModalOpen(true)
    }
    readLink()
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [isLoaded])

  // Auto-save whenever appData changes
  useEffect(() => {
    if (isLoaded) {
      saveAppStorage(appData).then((saved) => setIsSaveFailing(!saved))

      // Debounced auto-push to Cloudflare D1 if sync is active
      if (syncKey && autoSync && isOnline) {
        clearTimeout(autoSyncTimeoutRef.current)
        autoSyncTimeoutRef.current = setTimeout(() => {
          syncWithCloud(syncKey)
        }, 1500)
      }
    }
  }, [appData, isLoaded, syncKey, autoSync, isOnline])

  const forgetSync = () => {
    clearTimeout(autoSyncTimeoutRef.current)
    setSyncKey(null)
    setLastSyncTime(null)
    saveSyncPreferences(null, false)
    syncBaseStore.clear().catch(() => {})
  }

  const waitForSync = async () => {
    while (syncRunRef.current.active) await new Promise((resolve) => setTimeout(resolve, 100))
  }

  // Core Cloudflare Sync handler. One run at a time; a request made during a run repeats it afterwards
  const syncWithCloud = useCallback(
    async (key: string, mustExist = false): Promise<boolean> => {
      if (syncRunRef.current.active) {
        syncRunRef.current.again = true
        return false
      }
      syncRunRef.current = { active: true, again: false }
      setIsSyncing(true)
      setSyncError(null)
      let succeeded = false

      try {
        const sent = appDataRef.current
        const { data, updatedAt } = await synchronize(key, sent, { mustExist })
        // Keep whatever was edited while the request was running
        const next = appDataRef.current === sent ? data : mergeData(sent, appDataRef.current, data)
        if (next !== appDataRef.current) {
          appDataRef.current = next
          setAppData(next)
        }
        setLastSyncTime(updatedAt)
        succeeded = true
      } catch (err) {
        console.warn('Sync error:', err)
        const code = err instanceof SyncError ? err.code : 'server'
        setSyncError(code)
        if (code === 'deleted') forgetSync()
      } finally {
        const { again } = syncRunRef.current
        syncRunRef.current = { active: false, again: false }
        lastSyncRunRef.current = Date.now()
        setIsSyncing(false)
        if (again && succeeded) syncWithCloud(key)
      }
      return succeeded
    },
    []
  )

  // Pick up changes from other devices when coming back to the app
  useEffect(() => {
    if (!isLoaded || !syncKey || !autoSync || !isOnline) return
    const handleVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncRunRef.current > 15000) syncWithCloud(syncKey)
    }
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [isLoaded, syncKey, autoSync, isOnline, syncWithCloud])

  const handleManualSync = () => {
    if (!syncKey) return
    triggerHaptic('light')
    syncWithCloud(syncKey)
  }

  const handleEnableNewSyncKey = async () => {
    const newKey = generateSyncKey()
    setSyncKey(newKey)
    saveSyncPreferences(newKey, true, Date.now())
    triggerHaptic('medium')
    syncWithCloud(newKey)
  }

  const handleConnectSyncKey = async (key: string) => {
    triggerHaptic('medium')
    clearTimeout(autoSyncTimeoutRef.current)
    await waitForSync()
    // Trips already on this device are added to the cloud ones, not replaced
    if (await syncWithCloud(key, true)) {
      setSyncKey(key)
      setAutoSync(true)
      saveSyncPreferences(key, true, Date.now())
    }
    setPendingSyncKey(null)
  }

  const handleToggleAutoSync = (enabled: boolean) => {
    setAutoSync(enabled)
    if (syncKey) {
      saveSyncPreferences(syncKey, enabled, lastSyncTime ?? undefined)
    }
    triggerHaptic('light')
  }

  const handleDisconnectSync = () => {
    forgetSync()
    triggerHaptic('warning')
  }

  const handleDeleteCloudData = async () => {
    if (!syncKey) return
    clearTimeout(autoSyncTimeoutRef.current)
    await waitForSync()
    setIsSyncing(true)
    setSyncError(null)
    try {
      await deleteCloudData(syncKey)
      handleDisconnectSync()
    } catch (err) {
      console.warn('Cloud data was not deleted:', err)
      setSyncError(err instanceof SyncError ? err.code : 'server')
    } finally {
      setIsSyncing(false)
    }
  }

  // Active profile trips
  const activeProfile =
    appData.profiles.find((p) => p.id === appData.activeProfileId) || appData.profiles[0]
  const currentTrips = activeProfile.trips || []
  const isResidentMode = activeProfile.mode === 'eu_resident'
  const countryObj = EU_COUNTRIES.find((c) => c.code === (activeProfile.country || 'ES')) || EU_COUNTRIES[0]

  const home: TripPlace | undefined = isResidentMode ? { country: countryObj.code } : activeProfile.home

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        isTripModalOpen ||
        isBackupModalOpen ||
        isInfoModalOpen ||
        isProfileModalOpen ||
        isSyncModalOpen
      ) {
        return
      }

      // Do not treat typing in a field or browser shortcuts as app hotkeys
      const target = e.target as HTMLElement | null
      if (e.ctrlKey || e.metaKey || e.altKey || target?.closest?.('input, select, textarea')) return

      if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') {
        e.preventDefault()
        handleAddTrip()
      } else if (e.key === '1') {
        setActiveTab('trips')
      } else if (e.key === '2') {
        setActiveTab('planner')
      } else if (e.key === '3') {
        setActiveTab('calendar')
      } else if (e.key === '4') {
        setActiveTab('visited')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isTripModalOpen, isBackupModalOpen, isInfoModalOpen, isProfileModalOpen, isSyncModalOpen])

  // Calculate live summary for current active profile trips (Schengen 90/180)
  const summary = calculateSchengenSummary(currentTrips, referenceDate)

  // Trigger warning haptic if an overstay is detected in tourist mode
  useEffect(() => {
    if (!isResidentMode && summary.hasOverstay) {
      triggerHaptic('warning')
    }
  }, [summary.hasOverstay, isResidentMode])

  // Language Selection
  const handleSelectLanguage = async (newLang: Language) => {
    triggerHaptic('light')
    try {
      await loadLanguage(newLang)
      setLang(newLang)
      saveLanguage(newLang)
    } catch (err) {
      console.warn('Language is unavailable offline:', err)
    }
  }

  // Profile operations
  const handleSelectProfile = (profileId: string) => {
    setAppData((prev) => ({ ...prev, activeProfileId: profileId }))
  }

  const handleAddProfile = (
    name: string,
    color: string,
    mode: ProfileMode = 'schengen',
    country: string = 'ES'
  ) => {
    const newProfile: Profile = {
      id: `profile_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name,
      color,
      mode,
      country,
      taxTargetDays: 183,
      customAbsenceLimit: 182,
      trips: [],
    }
    setAppData((prev) => ({
      ...prev,
      activeProfileId: newProfile.id,
      profiles: [...prev.profiles, newProfile],
    }))
  }

  const handleUpdateProfile = (profileId: string, updates: Partial<Profile>) => {
    setAppData((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === profileId ? { ...p, ...updates } : p)),
    }))
  }

  const handleChangeVisited = (visited: TripPlace[]) => handleUpdateProfile(activeProfile.id, { visited })

  const handleDeleteProfile = (profileId: string) => {
    setAppData((prev) => {
      if (prev.profiles.length <= 1) return prev
      const remainingProfiles = prev.profiles.filter((p) => p.id !== profileId)
      const newActiveId =
        prev.activeProfileId === profileId ? remainingProfiles[0].id : prev.activeProfileId
      return {
        ...prev,
        activeProfileId: newActiveId,
        profiles: remainingProfiles,
      }
    })
  }

  // Trip operations on active profile
  const updateCurrentProfileTrips = (updater: (trips: Trip[]) => Trip[]) => {
    setAppData((prev) => {
      const updatedProfiles = prev.profiles.map((p) => {
        if (p.id === prev.activeProfileId) {
          return { ...p, trips: updater(p.trips) }
        }
        return p
      })
      return { ...prev, profiles: updatedProfiles }
    })
  }

  const handleSaveTrip = (trip: Trip) => {
    triggerHaptic('medium')
    updateCurrentProfileTrips((trips) => {
      const exists = trips.some((t) => t.id === trip.id)
      if (exists) {
        return trips.map((t) => (t.id === trip.id ? trip : t))
      }
      return [...trips, trip]
    })
    setIsTripModalOpen(false)
    setEditingTrip(null)
  }

  const handleFillPlaces = (places: Record<string, TripPlace[]>) =>
    updateCurrentProfileTrips((trips) => trips.map((t) => (places[t.id] ? { ...t, places: places[t.id] } : t)))

  const handleDeleteTrip = (tripId: string) => {
    triggerHaptic('medium')
    updateCurrentProfileTrips((trips) => trips.filter((t) => t.id !== tripId))
  }

  const handleEditTrip = (trip: Trip) => {
    triggerHaptic('light')
    setEditingTrip(trip)
    setIsTripModalOpen(true)
  }

  const handleAddTrip = () => {
    triggerHaptic('light')
    setEditingTrip(null)
    setIsTripModalOpen(true)
  }

  const handleStartOngoingTrip = (entryDate: string, title: string, notes: string, places?: TripPlace[]) => {
    triggerHaptic('success')
    const todayStr = toDateString(new Date())
    const effectiveExit = entryDate > todayStr ? entryDate : todayStr

    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      entryDate,
      exitDate: effectiveExit,
      title: title || undefined,
      notes: notes || undefined,
      places,
      isPlanned: false,
      ongoing: true,
    }

    // End any previously active ongoing trip, and append new active one
    updateCurrentProfileTrips((trips) => [
      ...trips.map((t) => (t.ongoing ? { ...t, ongoing: false, exitDate: effectiveExit } : t)),
      newTrip,
    ])
  }

  const handleEndOngoingTrip = (tripId: string, returnDate?: string) => {
    triggerHaptic('success')
    const finalReturnDate = returnDate || toDateString(new Date())

    updateCurrentProfileTrips((trips) =>
      trips.map((t) => {
        if (t.id === tripId) {
          const effectiveReturn =
            returnDate && returnDate >= t.entryDate ? returnDate : finalReturnDate
          return {
            ...t,
            ongoing: false,
            exitDate: effectiveReturn,
          }
        }
        return t
      })
    )
  }

  const handleAddPlannedTrip = (entryDate: string, exitDate: string, title: string) => {
    triggerHaptic('medium')
    const newTrip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      entryDate,
      exitDate,
      title,
      isPlanned: true,
    }
    updateCurrentProfileTrips((trips) => [...trips, newTrip])
    setActiveTab('trips')
  }

  const handleLoadSampleData = () => {
    triggerHaptic('medium')
    const today = new Date()
    const trip1End = subDays(today, 80)
    const trip1Start = subDays(trip1End, 14)

    const trip2End = subDays(today, 30)
    const trip2Start = subDays(trip2End, 20)

    const sampleTrips: Trip[] = [
      {
        id: 'sample_1',
        entryDate: toDateString(trip1Start),
        exitDate: toDateString(trip1End),
        title: countryName('IT', lang),
        places: [{ country: 'IT', city: 'Roma' }],
        isPlanned: false,
      },
      {
        id: 'sample_2',
        entryDate: toDateString(trip2Start),
        exitDate: toDateString(trip2End),
        title: countryName('DE', lang),
        places: [{ country: 'DE', city: 'Berlin' }],
        isPlanned: false,
      },
    ]

    updateCurrentProfileTrips(() => sampleTrips)
  }

  const handleClearAll = () => {
    triggerHaptic('error')
    updateCurrentProfileTrips(() => [])
  }

  if (isUnreadable) {
    return (
      <main role="alert" className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-bold text-white">{t.storageErrorTitle}</h1>
        <p className="max-w-md text-sm text-slate-300 leading-relaxed">{t.storageErrorDesc}</p>
        <button
          onClick={() => window.location.reload()}
          className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white active:scale-95 transition-all"
        >
          {t.retryBtn}
        </button>
      </main>
    )
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col pb-28 sm:pb-8 selection:bg-blue-600/30 selection:text-blue-200">
      {/* Top Header */}
      <Header
        lang={lang}
        t={t}
        activeProfile={activeProfile}
        isOnline={isOnline}
        hasUpdate={hasUpdate}
        isSyncActive={Boolean(syncKey)}
        onReloadApp={reloadApp}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onSelectLanguage={handleSelectLanguage}
        onOpenAddModal={handleAddTrip}
        onOpenBackupModal={() => setIsBackupModalOpen(true)}
        onOpenInfoModal={() => setIsInfoModalOpen(true)}
      />

      {isSaveFailing && (
        <button
          role="alert"
          onClick={() => setIsBackupModalOpen(true)}
          className="mx-3.5 mt-3 min-h-[44px] p-3 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-sm font-semibold text-amber-200 text-left"
        >
          {t.saveFailed}
        </button>
      )}

      {/* Blocks are placed by .home-grid in index.css: stacked on phones, up to three columns on desktops */}
      <main className="flex-1 max-w-[1500px] w-full mx-auto px-3.5 sm:px-6 pt-2 sm:pt-6 pb-8 home-grid">
        <div className="home-map">
          {isLoaded && (
            <Suspense fallback={null}>
              <TravelMap
                view={mapView}
                onChangeView={setMapView}
                profileId={activeProfile.id}
                trips={currentTrips}
                marks={activeProfile.visited}
                referenceDate={referenceDate}
                isResident={isResidentMode}
                home={home}
                onEditHome={() => setIsProfileModalOpen(true)}
                onSetHome={(next) => handleUpdateProfile(activeProfile.id, { home: next })}
                lang={lang}
                t={t}
                onChangeMarks={handleChangeVisited}
                onRingVisible={setIsRingVisible}
                onFillPlaces={handleFillPlaces}
              />
            </Suspense>
          )}
        </div>

        <div className="home-status flex flex-col gap-3">
          <StatusCard
            summary={summary}
            referenceDate={referenceDate}
            activeProfile={activeProfile}
            lang={lang}
            t={t}
            onReferenceDateChange={setReferenceDate}
            onResetReferenceDate={() => setReferenceDate(toDateString(new Date()))}
            onToggleProfileMode={() =>
              handleUpdateProfile(activeProfile.id, {
                mode: isResidentMode ? 'schengen' : 'eu_resident',
                country: activeProfile.country || 'ES',
              })
            }
            onUpdateCountry={(code) => handleUpdateProfile(activeProfile.id, { country: code })}
            onStartOngoingTrip={handleStartOngoingTrip}
            onEndOngoingTrip={handleEndOngoingTrip}
            onEditTrip={handleEditTrip}
          />
          {isRingVisible && <p className="order-first xl:order-none text-xs text-slate-400 leading-relaxed px-2">{t.mapRingHint}</p>}
        </div>

        <div className="home-panel space-y-4">
          <div className="grid grid-cols-4 p-1 bg-slate-900 border border-slate-800 rounded-2xl">
            <button
              onClick={() => {
                setActiveTab('trips')
                triggerHaptic('light')
              }}
              aria-pressed={activeTab === 'trips'}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-semibold rounded-xl transition-all min-h-[44px] ${
                activeTab === 'trips'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListFilter className="w-4 h-4 shrink-0" />
              <span>{t.tabTrips}</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('planner')
                triggerHaptic('light')
              }}
              aria-pressed={activeTab === 'planner'}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-semibold rounded-xl transition-all min-h-[44px] ${
                activeTab === 'planner'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{t.tabPlanner}</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('calendar')
                triggerHaptic('light')
              }}
              aria-pressed={activeTab === 'calendar'}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-semibold rounded-xl transition-all min-h-[44px] ${
                activeTab === 'calendar'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span>{t.tabCalendar}</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('visited')
                triggerHaptic('light')
              }}
              aria-pressed={activeTab === 'visited'}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-semibold rounded-xl transition-all min-h-[44px] ${
                activeTab === 'visited'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPinned className="w-4 h-4 shrink-0" />
              <span>{t.tabVisited}</span>
            </button>
          </div>

          <div className="animate-fade-in">
            {activeTab === 'trips' && (
              <TripList
                trips={currentTrips}
                lang={lang}
                t={t}
                isResidentMode={isResidentMode}
                home={home}
                onAddTrip={handleAddTrip}
                onEditTrip={handleEditTrip}
                onDeleteTrip={handleDeleteTrip}
                onLoadSampleData={handleLoadSampleData}
                onEndOngoingTrip={handleEndOngoingTrip}
              />
            )}

            {activeTab === 'planner' && (
              <PlannerView
                trips={currentTrips}
                lang={lang}
                t={t}
                onAddPlannedTrip={handleAddPlannedTrip}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                trips={currentTrips}
                selectedDate={referenceDate}
                lang={lang}
                t={t}
                onSelectDate={(date) => setReferenceDate(date)}
              />
            )}

            {activeTab === 'visited' && (
              <VisitedView
                trips={currentTrips}
                marks={activeProfile.visited}
                lang={lang}
                t={t}
                onChange={handleChangeVisited}
              />
            )}
          </div>

          <p className="hidden lg:block text-[11px] text-slate-500 text-center">{t.desktopShortcutsHint}</p>
        </div>
      </main>

      {/* =========================================================================
          SITE FOOTER & LEGAL DISCLAIMER
         ========================================================================= */}
      <footer className="mt-auto max-w-6xl w-full mx-auto px-4 py-5 sm:py-8 border-t border-slate-900 text-center space-y-2">
        <p className="text-[11px] text-slate-500 max-w-3xl mx-auto leading-relaxed">
          ⚖️ <span className="text-slate-400 font-medium">{t.disclaimerShort}</span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-400 pt-1">
          <button
            onClick={() => setIsInfoModalOpen(true)}
            className="text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors cursor-pointer min-h-[44px]"
          >
            {t.disclaimerTitle} & {t.aboutRule}
          </button>
          <span className="text-slate-600 hidden xs:inline">•</span>
          <a
            href="https://ec.europa.eu/assets/home-affairs/schengen-calculator/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-200 inline-flex items-center min-h-[44px] gap-1 transition-colors text-slate-400"
          >
            <span>{t.officialEuCalculatorLink}</span>
            <ExternalLink className="w-3 h-3 text-slate-500" />
          </a>
          <span className="text-slate-600 hidden xs:inline">•</span>
          <a
            href="https://github.com/Naykitin/schengen-visa-calculator"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-200 inline-flex items-center min-h-[44px] gap-1 transition-colors text-slate-400"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3 h-3 text-slate-500" />
          </a>
        </div>

        <p className="text-[11px] text-slate-500 pt-1">
          Naymad by <a href="https://github.com/Naykitin" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-slate-200 underline">Naykitin</a> • {t.allRightsReserved}
        </p>
      </footer>

      {/* =========================================================================
          MOBILE BOTTOM FLOATING ACTION BUTTON
         ========================================================================= */}
      <div className={`sm:hidden fixed bottom-4 right-4 z-40 safe-mb-bottom transition-transform duration-200 ${isAddHidden ? 'translate-y-28' : ''}`}>
        <button
          onClick={handleAddTrip}
          className="w-14 h-14 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/40 flex items-center justify-center border border-blue-400/30 active:scale-95 transition-all"
          aria-label={t.addTrip}
        >
          <Plus className="w-7 h-7" />
        </button>
      </div>

      {/* =========================================================================
          LAZY-LOADED MODALS (Loaded on-demand to optimize bundle size & LCP)
         ========================================================================= */}
      <Suspense fallback={null}>
        {isTripModalOpen && (
          <TripModal
            isOpen={isTripModalOpen}
            initialTrip={editingTrip}
            existingTrips={currentTrips}
            lang={lang}
            t={t}
            isResidentMode={isResidentMode}
            countryName={countryName(countryObj.code, lang)}
            home={home}
            onClose={() => {
              setIsTripModalOpen(false)
              setEditingTrip(null)
            }}
            onSave={handleSaveTrip}
            onEditHome={() => setIsProfileModalOpen(true)}
            isCovered={isProfileModalOpen}
          />
        )}

        {isBackupModalOpen && (
          <BackupModal
            isOpen={isBackupModalOpen}
            data={appData}
            lang={lang}
            t={t}
            onClose={() => setIsBackupModalOpen(false)}
            onImportData={(updatedData) => setAppData(updatedData)}
            onClearAll={handleClearAll}
          />
        )}

        {isProfileModalOpen && (
          <ProfileModal
            isOpen={isProfileModalOpen}
            data={appData}
            lang={lang}
            t={t}
            onClose={() => setIsProfileModalOpen(false)}
            onSelectProfile={handleSelectProfile}
            onAddProfile={handleAddProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
          />
        )}

        {isSyncModalOpen && (
          <SyncModal
            isOpen={isSyncModalOpen}
            syncKey={syncKey}
            autoSync={autoSync}
            lastSyncTime={lastSyncTime}
            isSyncing={isSyncing}
            syncError={syncError}
            t={t}
            pendingKey={pendingSyncKey}
            onDeclinePending={() => {
              setPendingSyncKey(null)
              setIsSyncModalOpen(false)
            }}
            onDeleteCloudData={handleDeleteCloudData}
            onClose={() => {
              setPendingSyncKey(null)
              setIsSyncModalOpen(false)
            }}
            onEnableNewSyncKey={handleEnableNewSyncKey}
            onConnectSyncKey={handleConnectSyncKey}
            onToggleAutoSync={handleToggleAutoSync}
            onManualSync={handleManualSync}
            onDisconnectSync={handleDisconnectSync}
          />
        )}

        {isInfoModalOpen && (
          <InfoModal
            isOpen={isInfoModalOpen}
            t={t}
            onClose={() => setIsInfoModalOpen(false)}
          />
        )}
      </Suspense>
    </div>
  )
}

export default App
