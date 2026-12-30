import type { Locale } from 'date-fns'
import type { SyncErrorCode } from './sync'
import { pack as en } from './i18n/en'

export type Language = 'en' | 'uk' | 'de' | 'fr' | 'pl'

export interface SupportedLanguageInfo {
  code: Language
  label: string
  flag: string
}

export const SUPPORTED_LANGUAGES: SupportedLanguageInfo[] = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'pl', label: 'Polski', flag: '🇵🇱' },
  { code: 'uk', label: 'Українська', flag: '🇺🇦' },
]

export interface LanguagePack {
  t: TranslationDictionary
  locale: Locale
}

// English is always there as a fallback; the others are downloaded only when chosen
const packs: Partial<Record<Language, LanguagePack>> = { en }
const loaders: Record<Language, () => Promise<{ pack: LanguagePack }>> = {
  en: async () => ({ pack: en }),
  de: () => import('./i18n/de'),
  fr: () => import('./i18n/fr'),
  pl: () => import('./i18n/pl'),
  uk: () => import('./i18n/uk'),
}

/** Must finish before the language is used in the interface */
export async function loadLanguage(lang: Language): Promise<void> {
  packs[lang] ??= (await loaders[lang]()).pack
}

export const getTranslation = (lang: Language): TranslationDictionary => (packs[lang] ?? en).t
export const getDateLocale = (lang: Language): Locale => (packs[lang] ?? en).locale

const LANGUAGE_KEY = 'schengen_language'
const isLanguage = (code: unknown): code is Language => SUPPORTED_LANGUAGES.some((l) => l.code === code)

/** The saved choice, then the browser language */
export function initialLanguage(): Language {
  const codes = [localStorage.getItem(LANGUAGE_KEY), navigator.language?.slice(0, 2).toLowerCase()]
  return codes.find(isLanguage) ?? 'en'
}

export const saveLanguage = (lang: Language) => localStorage.setItem(LANGUAGE_KEY, lang)

export interface TranslationDictionary {
  // App Header
  appTitle: string
  appSubtitle: string
  backupAndExport: string
  aboutRule: string
  addTrip: string
  trip: string

  // Offline & Updates
  offlineBadge: string
  onlineBadge: string
  updateAvailableTitle: string
  updateNowBtn: string

  // Profiles
  profilesTitle: string
  addProfile: string
  profileNamePlaceholder: string
  deleteProfile: string
  cannotDeleteOnlyProfile: string
  myPassport: string
  activeProfileLabel: string

  // Mode Switcher (Schengen vs Resident)
  profileModeLabel: string
  modeSchengen: string
  modeSchengenDesc: string
  modeResident: string
  modeResidentDesc: string
  homeCountryLabel: string
  taxTargetDaysLabel: string

  // Cloudflare Sync
  syncModalTitle: string
  syncActiveBadge: string
  syncDisabledBadge: string
  syncNowBtn: string
  syncingText: string
  lastSyncedAt: (time: string) => string
  createSyncKeyBtn: string
  connectExistingDeviceBtn: string
  enterSyncKeyPlaceholder: string
  connectBtn: string
  pairingUrlCopied: string
  copyPairingLinkBtn: string
  copyKeyBtn: string
  copiedBtn: string
  disconnectSyncBtn: string
  autoSyncToggleTitle: string
  autoSyncToggleDesc: string
  syncExplainerTitle: string
  syncExplainerDesc: string

  // Status Card (Schengen Visitor Mode)
  referenceDate: string
  resetToday: string
  overstayWarningTitle: string
  overstayWarningDesc: (firstDate?: string) => string
  daysRemaining: string
  of90: string
  daysUsed: string
  days: string
  last180Days: string
  quotaUsage: string
  inSchengen: string
  outsideSchengen: string
  limitExhausted: string
  stayPermitted: string
  entryPermitted: string
  continuousStayRemaining: (days: number) => string
  canEnterConsecutively: (days: number) => string
  recoveryTitle: string
  daysGained: (days: number) => string

  // Status Card (EU Resident & Tax Mode)
  residentHeaderBadge: (countryName: string) => string
  taxYearTitle: (year: number) => string
  daysInCountry: (countryName: string) => string
  daysOutsideCountry: string
  taxSecuredBadge: string
  taxNotYetSecuredBadge: string
  taxRequirementMet: (target: number, countryName?: string) => string
  taxDaysNeeded: (needed: number) => string
  safeRemainingAbroad: (days: number) => string
  taxLimitExceeded: string
  taxMilestone183: string
  abroadTripListTitle: string
  logAbroadTripBtn: string
  abroadTripModalTitle: string
  abroadTripEditModalTitle: string
  abroadDuration: (days: number) => string
  permResidence5YearTitle: string
  permResidence5YearDesc: (used: number, limit: number) => string
  permResidenceSafe: string
  permResidenceWarning: string
  singleTripViolationAlert: string
  switchToResidentBtn: string
  switchToSchengenBtn: string

  // Live Trip Tracker ("Currently Abroad / I Have Returned")
  liveStayTitle: string
  currentlyAbroadLive: (countryName?: string) => string
  currentlyInSchengenLive: (countryName?: string) => string
  dayCountSince: (day: number, date: string) => string
  safeDaysRemainingAbroad: (days: number) => string
  returnedTodayBtn: string
  departedSchengenTodayBtn: string
  pickReturnDateBtn: string
  pickDepartureDateBtn: string
  iAmLeavingNowBtn: string
  iEnteredSchengenNowBtn: string
  ongoingTripBadge: string
  ongoingCheckboxTitle: string
  ongoingCheckboxSubtitle: string
  ongoingDynamicDurationHint: string
  destinationCountryLabel: string
  selectCountryPrompt: string
  returnDateModalTitle: string
  confirmReturnBtn: string
  presentDate: string
  quickStartAbroadTitle: string
  quickStartAbroadDesc: string
  quickStartSchengenTitle: string
  quickStartSchengenDesc: string
  startTrackingBtn: string

  // Tabs & Navigation
  tabTrips: string
  tabPlanner: string
  tabCalendar: string
  mapLabel: string
  mapLoading: string
  mapUnavailable: string
  mapNoRoute: string
  mapPlay: string
  mapPause: string
  mapZoomIn: string
  mapZoomOut: string
  mapSwitchMode: string
  mapVisited: string
  mapHome: string
  mapOutsideSchengen: string
  mapUnmark: string
  mapClose: string
  mapRingHint: string
  mapDetectPrompt: string
  mapDetectTitle: string
  mapDetectApply: string
  mapDetectLater: string
  mapViewLabel: string
  mapNow: string
  mapRingLegend: string
  homeLabel: string
  homePrompt: string
  homeChange: string
  homeHint: string
  homeSuggest: string
  homeSuggestYes: string
  homeSuggestNo: string
  homeFrom: string
  homeChoose: string
  tabVisited: string
  visitedCountriesLabel: string
  visitedWorldLabel: string
  visitedSchengenLabel: string
  visitedAddBtn: string
  visitedFromTrips: string
  visitedEmpty: string
  visitedHint: string

  // Trip List
  tripsHistoryTitle: string
  noTripsTitle: string
  noTripsDesc: string
  addFirstTrip: string
  loadSamples: string
  plannedBadge: string
  singleDay: string
  durationDays: (days: number) => string
  editTrip: string
  deleteTrip: string

  // Trip Modal
  modalNewTripTitle: string
  modalEditTripTitle: string
  entryDateLabel: string
  exitDateLabel: string
  placesLabel: string
  countryPlaceholder: string
  cityPlaceholder: string
  addPlaceBtn: string
  removePlaceBtn: string
  schengenCountriesGroup: string
  otherCountriesGroup: string
  titleLabel: string
  titlePlaceholder: string
  notesLabel: string
  notesPlaceholder: string
  plannedCheckboxTitle: string
  plannedCheckboxSubtitle: string
  cancelBtn: string
  saveBtn: string
  errSelectDates: string
  errExitBeforeEntry: string
  maxUsedDuringTrip: (used: number) => string
  overstayAlert: string
  overstayStartsFrom: (date: string) => string

  // Planner
  plannerModeEarliest: string
  plannerModeCheck: string
  earliestSearchTitle: string
  earliestSearchDesc: string
  desiredDaysLabel: string
  searchFromDateLabel: string
  tripPossibleTitle: string
  tripPossibleDesc: (duration: number) => string
  addAsPlanBtn: string
  noDatesFoundTitle: (days: number) => string
  noDatesFoundDesc: string
  checkDatesTitle: string
  checkDatesDesc: string
  tripLegalTitle: string
  tripViolationTitle: string
  violationStartsFrom: (date: string) => string
  selectValidDatesHint: string

  // Calendar
  todayBtn: string
  legendTrip: string
  legendPlan: string
  legendOverstay: string
  legendToday: string
  dayDetailsInSchengen: (title?: string) => string
  dayDetailsOutside: string
  remainingAllowance: (rem: number) => string

  // Backup & Data
  backupModalTitle: string
  browserPersistenceTitle: string
  browserPersistenceActive: string
  browserPersistenceStandard: string
  enablePersistenceBtn: string
  persistenceProtectedBadge: string
  persistenceGrantedToast: string
  persistenceDeniedHint: string
  fileBackupSectionTitle: string
  exportFileBtn: string
  importFileBtn: string
  cloudSyncTitle: string
  cloudSyncDesc: string
  dangerZoneClearAll: string
  dangerZoneConfirmText: string
  confirmClearAllBtn: string
  importSuccess: (count: number) => string
  importError: (err: string) => string

  // Info Modal
  infoModalTitle: string
  infoMainPrincipleTitle: string
  infoMainPrincipleText: string
  infoSlidingWindowTitle: string
  infoSlidingWindowText: string
  infoKeyRulesTitle: string
  infoRule1: string
  infoRule2: string
  infoRule3: string
  infoOpenSourceBadge: string

  // Desktop shortcuts
  desktopShortcutsHint: string

  // Legal Disclaimer & Footer
  disclaimerTitle: string
  disclaimerShort: string
  disclaimerFull: string
  officialEuCalculatorLink: string
  allRightsReserved: string

  storageErrorTitle: string
  storageErrorDesc: string
  retryBtn: string
  saveFailed: string
  syncConnectTitle: string
  syncConnectDesc: string
  syncConnectReplaces: string
  syncQrHint: string
  syncAppHint: string
  syncDeleteBtn: string
  syncDeleteConfirm: string
  syncKeyLabel: string
  syncPairTitle: string
  syncPairDesc: string
  syncReady: string
  syncOnlyHere: string
  syncKeyTooShort: string
  orLabel: string
  syncErrors: Record<SyncErrorCode, string>
  leaveBy: (date: string) => string
  returnBy: (date: string) => string
  leaveDaysLeft: (count: number) => string
  leaveToday: string
  leaveOver: string
  leaveRemindBtn: string
  exportTripsTitle: string
  exportCalendarBtn: string
  exportPdfBtn: string
  exportFailed: string
  pdfTitle: string
  pdfAsOf: (date: string) => string
  pdfUsed: (count: number) => string
  colEntry: string
  colExit: string
  colDays: string
  colPlace: string
  shareMapBtn: string
  shareMapTitle: string
  shareBtn: string
  downloadBtn: string
  syncOn: string
  syncShort: string
  selectLanguage: string
  profilesSubtitle: string
  activeBadge: string
  tripsRecorded: (count: number) => string
  profilesRecorded: (count: number) => string
  visitorBadge: string
  visitorShort: string
  residentShort: string
  colorLabel: string
  departureDateLabel: string
  returnDateLabel: string
  absenceDurationLabel: string
  stayDurationLabel: string
  staySubtitle: string
  absenceSubtitle: (name: string) => string
  defaultTripTitle: string
  defaultAbsenceTitle: string
  startBtn: string
  longestAbsence: (count: number) => string
  exceededBadge: string
  healthyBadge: string
  previousBtn: string
  nextBtn: string
  yesterdayBtn: string
  cityOrPurposePlaceholder: string
  tripStartedOn: (date: string) => string
  enteredOn: (date: string) => string
  whenReturned: string
  whenDeparted: string
  absenceTooLong: string
  absenceTooLongDesc: string
  absenceTitlePlaceholder: string
  plannedAbsenceHint: string
  savingText: string
  savedText: string
  plannedTripTitle: string
  invalidFile: string
}
