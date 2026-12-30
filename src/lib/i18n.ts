import { enUS, uk, de, fr, pl } from 'date-fns/locale'
import type { Locale } from 'date-fns'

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

export function getDateLocale(lang: Language): Locale {
  switch (lang) {
    case 'uk':
      return uk
    case 'de':
      return de
    case 'fr':
      return fr
    case 'pl':
      return pl
    default:
      return enUS
  }
}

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
  syncSetupInstructionsTitle: string
  syncSetupInstructionsDesc: string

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
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    appTitle: 'Naymad',
    appSubtitle: 'Schengen & EU Residence Suite',
    backupAndExport: 'Backup & Data',
    aboutRule: 'About 90/180 Rule & Residence',
    addTrip: 'Add Trip',
    trip: 'Trip',

    offlineBadge: 'Offline Mode',
    onlineBadge: 'Online',
    updateAvailableTitle: 'New update available!',
    updateNowBtn: 'Update App',

    profilesTitle: 'Manage Profiles',
    addProfile: 'Add Profile',
    profileNamePlaceholder: 'e.g. My TIE / Blue Card, Partner, Child',
    deleteProfile: 'Delete Profile',
    cannotDeleteOnlyProfile: 'Cannot delete the only profile.',
    myPassport: 'My Passport',
    activeProfileLabel: 'Active Profile',

    profileModeLabel: 'Calculation Mode',
    modeSchengen: '🇪🇺 Schengen Visitor (90/180)',
    modeSchengenDesc: 'For short-stay tourists & visitors without EU residency (max 90 days per 180-day window).',
    modeResident: '🌍 EU Resident & Tax Tracker',
    modeResidentDesc:
      'Pan-European tax residency (≥183 days) & absence limits for EU residence permit holders in any member state (Germany, Spain, Portugal, France, Italy, etc.).',
    homeCountryLabel: 'Home Country of Residence (EU Member State)',
    taxTargetDaysLabel: 'Tax Residency Target Days',

    syncModalTitle: 'Cloudflare Cloud Sync',
    syncActiveBadge: 'Cloud Sync Active',
    syncDisabledBadge: 'Local Offline Storage',
    syncNowBtn: 'Sync Now',
    syncingText: 'Syncing with Cloudflare...',
    lastSyncedAt: (time) => `Last synced: ${time}`,
    createSyncKeyBtn: 'Generate New Sync Key',
    connectExistingDeviceBtn: 'Pair with Existing Key',
    enterSyncKeyPlaceholder: 'Paste your sync key (e.g. vg_...)',
    connectBtn: 'Connect',
    pairingUrlCopied: 'Pairing link copied to clipboard!',
    copyPairingLinkBtn: 'Copy 1-Click Pairing Link',
    copyKeyBtn: 'Copy Sync Key',
    copiedBtn: 'Copied!',
    disconnectSyncBtn: 'Disconnect Sync',
    autoSyncToggleTitle: 'Automatic Cloud Sync',
    autoSyncToggleDesc: 'Automatically sync changes to your Cloudflare D1 database after adding or editing trips.',
    syncExplainerTitle: 'Zero-Password Cloud Pairing',
    syncExplainerDesc:
      'Your anonymous high-entropy sync key encrypts and isolates your trips in your private Cloudflare D1 table. No email or password needed.',
    syncSetupInstructionsTitle: 'How to pair devices in 5 seconds:',
    syncSetupInstructionsDesc:
      'Generate a key on this device, then click "Copy 1-Click Pairing Link" and open that URL on your phone or tablet. All devices will pair instantly.',

    referenceDate: 'Reference Date:',
    resetToday: 'Reset to Today',
    overstayWarningTitle: 'Overstay detected!',
    overstayWarningDesc: (firstDate) =>
      `Trip records contain stays exceeding the 90/180 rule limit (first violation on ${firstDate || 'unknown'}).`,
    daysRemaining: 'Days Remaining',
    of90: 'of 90',
    daysUsed: 'Days Used',
    days: 'days',
    last180Days: 'In the rolling 180-day window',
    quotaUsage: '90-day quota consumed',
    inSchengen: 'Currently in Schengen',
    outsideSchengen: 'Currently outside Schengen',
    limitExhausted: 'Limit Exhausted',
    stayPermitted: 'Stay Permitted',
    entryPermitted: 'Entry Allowed',
    continuousStayRemaining: (days) => `Can stay for ${days} more days continuously`,
    canEnterConsecutively: (days) => `Can enter for ${days} consecutive days`,
    recoveryTitle: 'Upcoming allowance recoveries:',
    daysGained: (days) => `+${days} days`,

    residentHeaderBadge: (countryName) => `EU Resident: ${countryName}`,
    taxYearTitle: (year) => `EU Tax & Residence Year ${year}`,
    daysInCountry: (countryName) => `Days in ${countryName}`,
    daysOutsideCountry: 'Days Abroad (Absences)',
    taxSecuredBadge: 'EU Tax Residency Secured (≥183 Days)',
    taxNotYetSecuredBadge: 'Tax Target in Progress',
    taxRequirementMet: (target, countryName) =>
      `Requirement met! Spent ≥${target} days in ${countryName || 'home country'} this calendar year (EU tax residency secured).`,
    taxDaysNeeded: (needed) =>
      `Need ${needed} more days in home country to secure 183-day EU tax residency.`,
    safeRemainingAbroad: (days) => `Safe remaining absence allowance: ${days} days`,
    taxLimitExceeded: 'Exceeded 182-day absence limit (risk for tax residency)',
    taxMilestone183: 'Pan-European 183-Day Tax Threshold',
    abroadTripListTitle: 'Trips Abroad & Absences',
    logAbroadTripBtn: 'Log Trip Abroad',
    abroadTripModalTitle: 'Log Trip Abroad / Absence',
    abroadTripEditModalTitle: 'Edit Trip Abroad',
    abroadDuration: (days) => `Abroad for ${days} days`,
    permResidence5YearTitle: 'EU Permanent Residence (Directive 2003/109/EC)',
    permResidence5YearDesc: (used, limit) => `Absence in last 5 years: ${used} / ${limit} days allowed (max 10 months).`,
    permResidenceSafe: '5-Year Larga Duración quota is healthy',
    permResidenceWarning: 'Warning: 5-year absence exceeds 300-day EU threshold',
    singleTripViolationAlert: 'Warning: A single trip exceeded 6 months continuous absence.',
    switchToResidentBtn: 'Switch to EU Resident',
    switchToSchengenBtn: 'Switch to Schengen 90/180',

    // Live Trip Tracker
    liveStayTitle: 'Live Trip Tracker',
    currentlyAbroadLive: (countryName?: string) => `Currently abroad: ${countryName || 'Outside home country'}`,
    currentlyInSchengenLive: (countryName?: string) => `Currently in Schengen: ${countryName || 'Schengen Area'}`,
    dayCountSince: (day: number, date: string) => `Day ${day} (since ${date})`,
    safeDaysRemainingAbroad: (days: number) => `Safe absence remaining: ${days} days`,
    returnedTodayBtn: '🛬 I returned today',
    departedSchengenTodayBtn: '🛫 I departed today',
    pickReturnDateBtn: 'Returned on another date...',
    pickDepartureDateBtn: 'Departed on another date...',
    iAmLeavingNowBtn: '🛫 I am currently abroad / leaving now',
    iEnteredSchengenNowBtn: '🛬 I entered Schengen / currently here',
    ongoingTripBadge: 'Ongoing',
    ongoingCheckboxTitle: 'Ongoing trip (no return date yet)',
    ongoingCheckboxSubtitle: 'Counts days dynamically up to today until you log your return',
    ongoingDynamicDurationHint: 'Open-ended — counts dynamically up to today',
    destinationCountryLabel: 'Destination Country',
    selectCountryPrompt: 'Select country or type custom note',
    returnDateModalTitle: 'Confirm Return Date',
    confirmReturnBtn: 'Confirm Return',
    presentDate: 'Present',
    quickStartAbroadTitle: 'Leaving Home Country',
    quickStartAbroadDesc: 'Track days spent abroad without knowing your return date in advance.',
    quickStartSchengenTitle: 'Entered Schengen Area',
    quickStartSchengenDesc: 'Track live Schengen stay without a fixed departure date.',
    startTrackingBtn: 'Start Live Trip',

    tabTrips: 'Trips',
    tabPlanner: 'Planner',
    tabCalendar: 'Calendar',
    mapLabel: 'Map of trips and visited countries',
    mapLoading: 'Loading map…',
    mapUnavailable: 'The map could not be loaded',
    mapNoRoute: 'Add countries to trips to see your route',
    mapPlay: 'Fly the route',
    mapPause: 'Pause',
    mapZoomIn: 'Zoom in',
    mapZoomOut: 'Zoom out',
    mapSwitchMode: 'Switch between globe and flat map',
    mapVisited: 'Visited',
    mapHome: 'Home',
    mapOutsideSchengen: 'Outside Schengen',
    mapUnmark: 'Remove',
    mapClose: 'Close',
    mapRingHint: 'The ring is your last 180 days: red marks are days in Schengen, the white one is the calculation date.',
    mapDetectPrompt: 'Fill in places from trip titles',
    mapDetectTitle: 'Places found in titles',
    mapDetectApply: 'Add to trips',
    mapDetectLater: 'Not now',
    mapViewLabel: 'What to show on the map',
    mapNow: 'Here now',
    mapRingLegend: 'Days in Schengen',
    homeLabel: 'Your home',
    homePrompt: 'Where do you usually travel from? You only choose this once.',
    homeChange: 'Change',
    homeHint: 'Log only the time away from home. Days at home in a Schengen country are not counted, which is right only if you have a residence permit there.',
    homeSuggest: 'You usually fly from here. Set as home?',
    homeSuggestYes: 'Yes, this is home',
    homeSuggestNo: 'No',
    homeFrom: 'From',
    homeChoose: 'Choose home',
    tabVisited: 'Been there',
    visitedCountriesLabel: 'countries',
    visitedWorldLabel: 'of the world',
    visitedSchengenLabel: 'Schengen',
    visitedAddBtn: 'Mark as visited',
    visitedFromTrips: 'from trips',
    visitedEmpty: 'Mark the first country you have been to. Countries from your trips appear here on their own.',
    visitedHint: 'Marks without dates do not affect the 90/180 calculation.',

    tripsHistoryTitle: 'Trip History & Plans',
    noTripsTitle: 'No trips added yet',
    noTripsDesc: 'Add your past trips or plan future visits to compute your allowance.',
    addFirstTrip: 'Add first trip',
    loadSamples: 'Load sample trips',
    plannedBadge: 'Planned',
    singleDay: '1 day',
    durationDays: (days) => `${days} days`,
    editTrip: 'Edit trip',
    deleteTrip: 'Delete trip',

    modalNewTripTitle: 'Add New Trip',
    modalEditTripTitle: 'Edit Trip',
    entryDateLabel: 'Entry Date (First Day in Schengen)',
    exitDateLabel: 'Exit Date (Last Day in Schengen)',
    placesLabel: 'Where to (optional)',
    countryPlaceholder: 'Country',
    cityPlaceholder: 'City',
    addPlaceBtn: 'Add another place',
    removePlaceBtn: 'Remove place',
    schengenCountriesGroup: 'Schengen countries',
    otherCountriesGroup: 'Other countries',
    titleLabel: 'Trip Title (Optional)',
    titlePlaceholder: 'e.g. Rome Vacation, Business in Berlin',
    notesLabel: 'Notes (Optional)',
    notesPlaceholder: 'Flight info, hotel, companion details...',
    plannedCheckboxTitle: 'Mark as planned / future trip',
    plannedCheckboxSubtitle: 'Helps forecast your visa balance without affecting historical stats',
    cancelBtn: 'Cancel',
    saveBtn: 'Save Trip',
    errSelectDates: 'Please select both entry and exit dates.',
    errExitBeforeEntry: 'Exit date cannot be earlier than entry date.',
    maxUsedDuringTrip: (used) => `Peak usage during this trip: ${used}/90 days`,
    overstayAlert: 'This trip causes an overstay of the 90/180 rule!',
    overstayStartsFrom: (date) => `Violation starts on ${date}`,

    plannerModeEarliest: 'When can I travel?',
    plannerModeCheck: 'Check my dates',
    earliestSearchTitle: 'Earliest Available Entry Date',
    earliestSearchDesc: 'Finds the nearest date you can enter for your desired stay without violating the 90/180 rule.',
    desiredDaysLabel: 'How many days do you want to stay?',
    searchFromDateLabel: 'Search starting from date:',
    tripPossibleTitle: 'TRIP IS FULLY COMPLIANT!',
    tripPossibleDesc: (duration) => `Duration: ${duration} consecutive days without any 90/180 rule violation.`,
    addAsPlanBtn: 'Add to planned trips',
    noDatesFoundTitle: (days) => `No legal period found for ${days} days within next 365 days.`,
    noDatesFoundDesc: 'Try reducing the stay duration or deleting overlapping planned trips.',
    checkDatesTitle: 'Check Planned Dates',
    checkDatesDesc: 'Simulate specific travel dates against your past trips to verify compliance.',
    tripLegalTitle: 'Proposed stay is compliant! (Max 90 days used)',
    tripViolationTitle: 'Proposed stay causes an overstay!',
    violationStartsFrom: (date) => `Violation occurs on ${date}.`,
    selectValidDatesHint: 'Select valid entry and exit dates to check compliance.',

    todayBtn: 'Today',
    legendTrip: 'Trip',
    legendPlan: 'Planned',
    legendOverstay: 'Overstay (>90)',
    legendToday: 'Today',
    dayDetailsInSchengen: (title) => `In Schengen ${title ? `(${title})` : ''}`,
    dayDetailsOutside: 'Outside Schengen',
    remainingAllowance: (rem) => `Remaining: ${rem} days`,

    backupModalTitle: 'Backup & Data Management',
    browserPersistenceTitle: 'Browser Eviction Protection',
    browserPersistenceActive: 'Persistent Storage Granted',
    browserPersistenceStandard: 'Standard Storage',
    enablePersistenceBtn: 'Enable Persistent Storage',
    persistenceProtectedBadge: 'Protected',
    persistenceGrantedToast: 'Persistent storage granted! Your trips are protected from automatic browser eviction.',
    persistenceDeniedHint: 'Browser requires adding the app to Home Screen (or bookmarking) before granting persistence. Your trips are already safe in IndexedDB and Cloud Sync.',
    fileBackupSectionTitle: 'File Backup (JSON)',
    exportFileBtn: 'Export JSON Backup',
    importFileBtn: 'Import JSON Backup',
    cloudSyncTitle: 'Cloudflare Cloud Sync (D1 Database)',
    cloudSyncDesc:
      'Connect anonymous cloud synchronization to access and manage your trips seamlessly across all your devices.',
    dangerZoneClearAll: 'Clear All Trips',
    dangerZoneConfirmText: 'Are you sure you want to delete all trips in the active profile? This cannot be undone.',
    confirmClearAllBtn: 'Yes, Delete All',
    importSuccess: (count) => `Successfully imported ${count} trips!`,
    importError: (err) => `Failed to import: ${err}`,

    infoModalTitle: 'How Do Schengen & Residence Rules Work?',
    infoMainPrincipleTitle: '1. Schengen 90/180 Rule (For Visitors)',
    infoMainPrincipleText:
      'Non-EU citizens visiting the Schengen Area on visa-free travel or short-stay Type C visas can stay for a maximum of 90 days within any 180-day rolling period (EU Regulation 2016/399).',
    infoSlidingWindowTitle: '2. Pan-European 183-Day Tax Residency',
    infoSlidingWindowText:
      'Across all EU member states (Germany, Spain, Portugal, France, Italy, etc.), staying ≥183 days in your country of residence within a calendar year secures tax residency and demonstrates compliance for work/residence permits.',
    infoKeyRulesTitle: '3. EU Permanent Residence (Directive 2003/109/EC):',
    infoRule1:
      'For EU Long-Term / Permanent Residence (Larga Duración / Niederlassungserlaubnis), cumulative absences over 5 years must not exceed 10 months (300 days), and no single trip may exceed 6 consecutive months.',
    infoRule2:
      'Schengen Allowance Recovery: As time advances past 180 days since an old tourist trip, those days drop out of the rolling lookback window.',
    infoRule3:
      'Multi-Profile Freedom: Maintain separate profiles on the same device — e.g. one for your EU Residence & Tax status, and another for visiting family members under the 90/180 rule.',
    infoOpenSourceBadge: 'Open-Source (MIT License)',

    desktopShortcutsHint: 'Shortcuts: N — new trip, Esc — close modal, 1/2/3/4 — switch views',

    // Legal Disclaimer & Footer
    disclaimerTitle: 'Legal Disclaimer',
    disclaimerShort: 'Not an official EU government resource. This calculator is an informational assisting tool only and does not constitute legal, visa, or tax advice.',
    disclaimerFull: 'This application is an independent open-source assisting tool designed to help travelers and EU residents calculate days of stay. It is not affiliated with, endorsed by, or operated by the European Union or any national government authority. The calculation results do not confer a legal right to stay or tax status. Final decisions regarding entry, permitted duration of stay, and visa compliance are made exclusively by competent border control and immigration authorities in accordance with the Schengen Borders Code (EU Regulation 2016/399).',
    officialEuCalculatorLink: 'Official EU Commission Calculator',
    allRightsReserved: 'Privacy-first: 100% client-side calculations.',
  },

  de: {
    appTitle: 'Naymad',
    appSubtitle: 'Schengen- & Residenz-Suite',
    backupAndExport: 'Sicherung & Daten',
    aboutRule: 'Über die 90/180-Regel & Residenz',
    addTrip: 'Reise hinzufügen',
    trip: 'Reise',

    offlineBadge: 'Offline-Modus',
    onlineBadge: 'Online',
    updateAvailableTitle: 'Neues Update verfügbar!',
    updateNowBtn: 'App aktualisieren',

    profilesTitle: 'Profile verwalten',
    addProfile: 'Profil hinzufügen',
    profileNamePlaceholder: 'z.B. Blaue Karte, Partner, Kind',
    deleteProfile: 'Profil löschen',
    cannotDeleteOnlyProfile: 'Das einzige Profil kann nicht gelöscht werden.',
    myPassport: 'Mein Pass',
    activeProfileLabel: 'Aktives Profil',

    profileModeLabel: 'Berechnungsmodus',
    modeSchengen: '🇪🇺 Schengen-Besucher (90/180)',
    modeSchengenDesc: 'Für Touristen und Gäste ohne EU-Aufenthaltstitel (max. 90 Tage pro 180-Tage-Fenster).',
    modeResident: '🌍 EU-Residenz & Steuer-Tracker',
    modeResidentDesc:
      'Paneuropäische Steueransässigkeit (≥183 Tage) & Abwesenheitskontrolle für Inhaber von EU-Aufenthaltstiteln (Deutschland, Spanien, Frankreich usw.).',
    homeCountryLabel: 'Wohnsitzland (EU-Mitgliedstaat)',
    taxTargetDaysLabel: 'Steueransässigkeits-Ziel (Tage)',

    syncModalTitle: 'Cloudflare Cloud-Sync',
    syncActiveBadge: 'Cloud-Sync aktiv',
    syncDisabledBadge: 'Lokaler Offline-Speicher',
    syncNowBtn: 'Jetzt synchronisieren',
    syncingText: 'Synchronisiere mit Cloudflare...',
    lastSyncedAt: (time) => `Zuletzt synchronisiert: ${time}`,
    createSyncKeyBtn: 'Neuen Sync-Schlüssel erstellen',
    connectExistingDeviceBtn: 'Mit vorhandenem Schlüssel verbinden',
    enterSyncKeyPlaceholder: 'Sync-Schlüssel einfügen (z.B. vg_...)',
    connectBtn: 'Verbinden',
    pairingUrlCopied: 'Kopplungslink in Zwischenablage kopiert!',
    copyPairingLinkBtn: '1-Klick-Kopplungslink kopieren',
    copyKeyBtn: 'Sync-Schlüssel kopieren',
    copiedBtn: 'Kopiert!',
    disconnectSyncBtn: 'Sync trennen',
    autoSyncToggleTitle: 'Automatische Cloud-Synchronisierung',
    autoSyncToggleDesc: 'Änderungen nach dem Hinzufügen oder Bearbeiten von Reisen automatisch in die Cloudflare D1-Datenbank übertragen.',
    syncExplainerTitle: 'Passwortlose Cloud-Kopplung',
    syncExplainerDesc:
      'Ihr anonymer Sync-Schlüssel isoliert Ihre Daten in Ihrer privaten Cloudflare D1-Tabelle. Keine Registrierung nötig.',
    syncSetupInstructionsTitle: 'Geräte in 5 Sekunden koppeln:',
    syncSetupInstructionsDesc:
      'Erstellen Sie einen Schlüssel, kopieren Sie den 1-Klick-Link und öffnen Sie ihn auf Ihrem Telefon oder Tablet.',

    referenceDate: 'Stichtag:',
    resetToday: 'Auf heute zurücksetzen',
    overstayWarningTitle: 'Überziehung festgestellt!',
    overstayWarningDesc: (firstDate) =>
      `Aufenthalte überschreiten das 90/180-Tage-Limit (erste Verletzung am ${firstDate || 'unbekannt'}).`,
    daysRemaining: 'Verbleibende Tage',
    of90: 'von 90',
    daysUsed: 'Verbrauchte Tage',
    days: 'Tage',
    last180Days: 'Im rollierenden 180-Tage-Fenster',
    quotaUsage: '90-Tage-Kontingent verbraucht',
    inSchengen: 'Derzeit im Schengen-Raum',
    outsideSchengen: 'Derzeit außerhalb des Schengen-Raums',
    limitExhausted: 'Kontingent erschöpft',
    stayPermitted: 'Aufenthalt erlaubt',
    entryPermitted: 'Einreise erlaubt',
    continuousStayRemaining: (days) => `Noch ${days} Tage am Stück erlaubt`,
    canEnterConsecutively: (days) => `Für ${days} aufeinanderfolgende Tage einreisen`,
    recoveryTitle: 'Kommende Tage-Rückgewinnung:',
    daysGained: (days) => `+${days} Tage`,

    residentHeaderBadge: (countryName) => `EU-Resident: ${countryName}`,
    taxYearTitle: (year) => `EU-Steuer- & Aufenthaltsjahr ${year}`,
    daysInCountry: (countryName) => `Tage in ${countryName}`,
    daysOutsideCountry: 'Tage im Ausland (Abwesenheit)',
    taxSecuredBadge: 'EU-Steueransässigkeit gesichert (≥183 Tage)',
    taxNotYetSecuredBadge: 'Tage bis 183 in Arbeit',
    taxRequirementMet: (target, countryName) =>
      `Bedingung erfüllt! ≥${target} Tage in ${countryName || 'Wohnsitzland'} in diesem Kalenderjahr verbracht (Steueransässigkeit gesichert).`,
    taxDaysNeeded: (needed) =>
      `Noch ${needed} Tage im Wohnsitzland erforderlich, um die 183-Tage-Steueransässigkeit zu sichern.`,
    safeRemainingAbroad: (days) => `Sichere verbleibende Abwesenheit: ${days} Tage`,
    taxLimitExceeded: '182-Tage-Abwesenheitsgrenze überschritten (Risiko für Steueransässigkeit)',
    taxMilestone183: 'Paneuropäische 183-Tage-Steuergrenze',
    abroadTripListTitle: 'Auslandsreisen & Abwesenheiten',
    logAbroadTripBtn: 'Auslandsaufenthalt erfassen',
    abroadTripModalTitle: 'Auslandsaufenthalt erfassen',
    abroadTripEditModalTitle: 'Auslandsaufenthalt bearbeiten',
    abroadDuration: (days) => `Im Ausland für ${days} Tage`,
    permResidence5YearTitle: 'Daueraufenthalt-EU (Richtlinie 2003/109/EG)',
    permResidence5YearDesc: (used, limit) =>
      `Abwesenheit in 5 Jahren: ${used} von ${limit} erlaubten Tagen (max. 10 Monate).`,
    permResidenceSafe: 'Kontingent für Daueraufenthalt ist im sicheren Bereich',
    permResidenceWarning: 'Warnung: 5-Jahres-Abwesenheit überschreitet das 300-Tage-Limit',
    singleTripViolationAlert: 'Warnung: Eine einzelne Reise überschritt 6 Monate ununterbrochene Abwesenheit.',
    switchToResidentBtn: 'Zu EU-Residenz wechseln',
    switchToSchengenBtn: 'Zu Schengen 90/180 wechseln',

    // Live Trip Tracker
    liveStayTitle: 'Live-Reisetracker',
    currentlyAbroadLive: (countryName?: string) => `Aktuell im Ausland: ${countryName || 'Außerhalb des Wohnsitzlandes'}`,
    currentlyInSchengenLive: (countryName?: string) => `Aktuell im Schengen-Raum: ${countryName || 'Schengen-Raum'}`,
    dayCountSince: (day: number, date: string) => `Tag ${day} (seit ${date})`,
    safeDaysRemainingAbroad: (days: number) => `Sichere verbleibende Abwesenheit: ${days} Tage`,
    returnedTodayBtn: '🛬 Ich bin heute zurückgekehrt',
    departedSchengenTodayBtn: '🛫 Ich bin heute ausgereist',
    pickReturnDateBtn: 'Anderes Rückreisedatum wählen...',
    pickDepartureDateBtn: 'Anderes Ausreisedatum wählen...',
    iAmLeavingNowBtn: '🛫 Ich bin aktuell im Ausland / verreise jetzt',
    iEnteredSchengenNowBtn: '🛬 Ich bin im Schengen-Raum eingereist',
    ongoingTripBadge: 'Laufend',
    ongoingCheckboxTitle: 'Laufende Reise (Rückreisedatum noch offen)',
    ongoingCheckboxSubtitle: 'Zählt Tage dynamisch bis heute, bis Sie Ihre Rückkehr protokollieren',
    ongoingDynamicDurationHint: 'Offenes Ende — zählt dynamisch bis heute',
    destinationCountryLabel: 'Zielland',
    selectCountryPrompt: 'Land auswählen oder Notiz eingeben',
    returnDateModalTitle: 'Rückreisedatum bestätigen',
    confirmReturnBtn: 'Rückkehr bestätigen',
    presentDate: 'Heute',
    quickStartAbroadTitle: 'Auslandsaufenthalt erfassen',
    quickStartAbroadDesc: 'Zählen Sie Abwesenheitstage in Echtzeit, auch ohne festes Rückreisedatum.',
    quickStartSchengenTitle: 'Einreise in Schengen-Raum',
    quickStartSchengenDesc: 'Erfassen Sie Ihren Schengen-Aufenthalt in Echtzeit ohne festes Ausreisedatum.',
    startTrackingBtn: 'Live-Reise starten',

    tabTrips: 'Reisen',
    tabPlanner: 'Planer',
    tabCalendar: 'Kalender',
    mapLabel: 'Karte der Reisen und besuchten Länder',
    mapLoading: 'Karte wird geladen…',
    mapUnavailable: 'Karte konnte nicht geladen werden',
    mapNoRoute: 'Fügen Sie Reisen Länder hinzu, um Ihre Route zu sehen',
    mapPlay: 'Route abfliegen',
    mapPause: 'Pause',
    mapZoomIn: 'Vergrößern',
    mapZoomOut: 'Verkleinern',
    mapSwitchMode: 'Zwischen Globus und Karte wechseln',
    mapVisited: 'Besucht',
    mapHome: 'Zuhause',
    mapOutsideSchengen: 'Außerhalb von Schengen',
    mapUnmark: 'Entfernen',
    mapClose: 'Schließen',
    mapRingHint: 'Der Ring zeigt die letzten 180 Tage: rote Striche sind Tage im Schengen-Raum, der weiße ist das Berechnungsdatum.',
    mapDetectPrompt: 'Orte aus Reisetiteln übernehmen',
    mapDetectTitle: 'In Titeln gefundene Orte',
    mapDetectApply: 'Zu Reisen hinzufügen',
    mapDetectLater: 'Nicht jetzt',
    mapViewLabel: 'Auf der Karte anzeigen',
    mapNow: 'Jetzt hier',
    mapRingLegend: 'Tage in Schengen',
    homeLabel: 'Ihr Zuhause',
    homePrompt: 'Von wo reisen Sie normalerweise ab? Das wählen Sie nur einmal.',
    homeChange: 'Ändern',
    homeHint: 'Erfassen Sie nur die Zeit außerhalb. Tage zu Hause in einem Schengen-Land werden nicht gezählt. Das stimmt nur, wenn Sie dort einen Aufenthaltstitel haben.',
    homeSuggest: 'Sie fliegen meist von hier. Als Zuhause festlegen?',
    homeSuggestYes: 'Ja, mein Zuhause',
    homeSuggestNo: 'Nein',
    homeFrom: 'Von',
    homeChoose: 'Zuhause wählen',
    tabVisited: 'Besucht',
    visitedCountriesLabel: 'Länder',
    visitedWorldLabel: 'der Welt',
    visitedSchengenLabel: 'Schengen',
    visitedAddBtn: 'Als besucht markieren',
    visitedFromTrips: 'aus Reisen',
    visitedEmpty: 'Markieren Sie das erste Land, in dem Sie waren. Länder aus Ihren Reisen erscheinen hier automatisch.',
    visitedHint: 'Markierungen ohne Datum beeinflussen die 90/180-Berechnung nicht.',

    tripsHistoryTitle: 'Reiseverlauf & Pläne',
    noTripsTitle: 'Noch keine Reisen erfasst',
    noTripsDesc: 'Tragen Sie vergangene oder geplante Reisen ein, um Ihr Guthaben zu berechnen.',
    addFirstTrip: 'Erste Reise hinzufügen',
    loadSamples: 'Beispieldaten laden',
    plannedBadge: 'Geplant',
    singleDay: '1 Tag',
    durationDays: (days) => `${days} Tage`,
    editTrip: 'Reise bearbeiten',
    deleteTrip: 'Reise löschen',

    modalNewTripTitle: 'Neue Reise hinzufügen',
    modalEditTripTitle: 'Reise bearbeiten',
    entryDateLabel: 'Einreisedatum (Erster Tag im Schengen-Raum)',
    exitDateLabel: 'Ausreisedatum (Letzter Tag im Schengen-Raum)',
    placesLabel: 'Wohin (optional)',
    countryPlaceholder: 'Land',
    cityPlaceholder: 'Stadt',
    addPlaceBtn: 'Weiteren Ort hinzufügen',
    removePlaceBtn: 'Ort entfernen',
    schengenCountriesGroup: 'Schengen-Länder',
    otherCountriesGroup: 'Andere Länder',
    titleLabel: 'Reisebezeichnung (Optional)',
    titlePlaceholder: 'z.B. Rom Urlaub, Geschäftstermin Berlin',
    notesLabel: 'Notizen (Optional)',
    notesPlaceholder: 'Flugdaten, Hotel, Begleitung...',
    plannedCheckboxTitle: 'Als geplante (zukünftige) Reise markieren',
    plannedCheckboxSubtitle: 'Ermöglicht Prognosen ohne Auswirkung auf vergangene Statistiken',
    cancelBtn: 'Abbrechen',
    saveBtn: 'Reise speichern',
    errSelectDates: 'Bitte Einreise- und Ausreisedatum angeben.',
    errExitBeforeEntry: 'Ausreisedatum darf nicht vor dem Einreisedatum liegen.',
    maxUsedDuringTrip: (used) => `Spitzenauslastung bei dieser Reise: ${used}/90 Tage`,
    overstayAlert: 'Diese Reise führt zu einer Überziehung der 90/180-Regel!',
    overstayStartsFrom: (date) => `Verletzung beginnt am ${date}`,

    plannerModeEarliest: 'Wann kann ich reisen?',
    plannerModeCheck: 'Daten prüfen',
    earliestSearchTitle: 'Frühestmögliches Einreisedatum',
    earliestSearchDesc: 'Findet das nächstmögliche Datum für die gewünschte Aufenthaltsdauer ohne 90/180-Verletzung.',
    desiredDaysLabel: 'Wie viele Tage möchten Sie bleiben?',
    searchFromDateLabel: 'Suche ab Datum:',
    tripPossibleTitle: 'REISE VOLLSTÄNDIG ERLAUBT!',
    tripPossibleDesc: (duration) => `Dauer: ${duration} Tage am Stück ohne Verletzung der 90/180-Regel.`,
    addAsPlanBtn: 'Zu geplanten Reisen hinzufügen',
    noDatesFoundTitle: (days) => `Kein zulässiger Zeitraum für ${days} Tage in den nächsten 365 Tagen gefunden.`,
    noDatesFoundDesc: 'Versuchen Sie, die Dauer zu verkürzen oder überschneidende geplante Reisen zu löschen.',
    checkDatesTitle: 'Konkrete Reisedaten prüfen',
    checkDatesDesc: 'Simulieren Sie Reisedaten im Abgleich mit vergangenen Aufenthalten.',
    tripLegalTitle: 'Geplanter Aufenthalt ist zulässig! (Max. 90 Tage genutzt)',
    tripViolationTitle: 'Geplanter Aufenthalt führt zu Überziehung!',
    violationStartsFrom: (date) => `Verletzung tritt auf am ${date}.`,
    selectValidDatesHint: 'Gültige Ein- und Ausreisedaten auswählen.',

    todayBtn: 'Heute',
    legendTrip: 'Reise',
    legendPlan: 'Planung',
    legendOverstay: 'Überziehung (>90)',
    legendToday: 'Heute',
    dayDetailsInSchengen: (title) => `Im Schengen-Raum ${title ? `(${title})` : ''}`,
    dayDetailsOutside: 'Außerhalb des Schengen-Raums',
    remainingAllowance: (rem) => `Guthaben: ${rem} Tage`,

    backupModalTitle: 'Sicherung & Datenverwaltung',
    browserPersistenceTitle: 'Browser-Bereinigungsschutz',
    browserPersistenceActive: 'Dauerhafter Speicher aktiv',
    browserPersistenceStandard: 'Standardspeicher',
    enablePersistenceBtn: 'Dauerhaften Speicher aktivieren',
    persistenceProtectedBadge: 'Geschützt',
    persistenceGrantedToast: 'Dauerhafter Speicher aktiv! Ihre Daten sind vor automatischer Bereinigung geschützt.',
    persistenceDeniedHint: 'Der Browser erfordert das Hinzufügen zum Startbildschirm oder Lesezeichen für dauerhaften Speicher. Ihre Reisen sind bereits lokal und in Cloud Sync gesichert.',
    fileBackupSectionTitle: 'Datei-Sicherung (JSON)',
    exportFileBtn: 'JSON-Sicherung exportieren',
    importFileBtn: 'JSON-Sicherung importieren',
    cloudSyncTitle: 'Cloudflare Cloud-Sync (D1-Datenbank)',
    cloudSyncDesc:
      'Verbinden Sie die Cloud-Synchronisierung, um Ihre Reisen auf all Ihren Geräten nahtlos abzugleichen.',
    dangerZoneClearAll: 'Alle Reisen löschen',
    dangerZoneConfirmText: 'Möchten Sie wirklich alle Reisen im aktiven Profil löschen? Dies kann nicht rückgängig gemacht werden.',
    confirmClearAllBtn: 'Ja, alle löschen',
    importSuccess: (count) => `${count} Reisen erfolgreich importiert!`,
    importError: (err) => `Fehler beim Import: ${err}`,

    infoModalTitle: 'Wie funktionieren Schengen- & Residenzregeln?',
    infoMainPrincipleTitle: '1. Schengen 90/180-Regel (Für Besucher)',
    infoMainPrincipleText:
      'Drittstaatsangehörige dürfen sich visumfrei oder mit Visum Typ C maximal 90 Tage innerhalb jedes 180-Tage-Fensters im Schengen-Raum aufhalten (EU-Verordnung 2016/399).',
    infoSlidingWindowTitle: '2. Paneuropäische 183-Tage-Steueransässigkeit',
    infoSlidingWindowText:
      'In allen EU-Ländern (Deutschland, Spanien, Frankreich usw.) sichert ein Aufenthalt von mindestens 183 Tagen im Kalenderjahr die Steueransässigkeit und Rechtssicherheit.',
    infoKeyRulesTitle: '3. Daueraufenthalt-EU (Richtlinie 2003/109/EG):',
    infoRule1:
      'Für die Niederlassungserlaubnis / Daueraufenthalt-EU darf die Gesamtabwesenheit in 5 Jahren 10 Monate (300 Tage) nicht überschreiten, und keine Einzelreise länger als 6 Monate dauern.',
    infoRule2:
      'Tage-Rückgewinnung: Vergehen 180 Tage seit einer früheren Reise, fallen diese Tage aus dem rollierenden Fenster heraus.',
    infoRule3:
      'Mehrere Profile: Sie können Profile für Ihre EU-Residenz und separate Profile für touristische Visa von Familienmitgliedern anlegen.',
    infoOpenSourceBadge: 'Open-Source (MIT-Lizenz)',

    desktopShortcutsHint: 'Tastenkürzel: N — neue Reise, Esc — schließen, 1/2/3/4 — Ansichten',

    // Legal Disclaimer & Footer
    disclaimerTitle: 'Rechtlicher Hinweis',
    disclaimerShort: 'Keine offizielle Regierungsquelle der EU. Dieser Rechner dient ausschließlich Informationszwecken und stellt keine Rechts- oder Steuerberatung dar.',
    disclaimerFull: 'Diese Anwendung ist ein unabhängiges Open-Source-Hilfsmittel zur Berechnung und Planung von Aufenthaltsdauern. Sie steht in keiner Verbindung zur Europäischen Union oder nationalen Behörden. Die Berechnungsergebnisse begründen keinen Rechtsanspruch auf Aufenthalt oder steuerlichen Status. Die endgültige Entscheidung über Einreise, zulässige Aufenthaltsdauer und Visa-Einhaltung treffen ausschließlich die Grenz- und Einwanderungsbehörden gemäß dem Schengener Grenzkodex (EU-Verordnung 2016/399).',
    officialEuCalculatorLink: 'Offizieller Rechner der EU-Kommission',
    allRightsReserved: 'Privatsphäre an erster Stelle: Alle Berechnungen laufen lokal auf Ihrem Gerät.',
  },

  fr: {
    appTitle: 'Naymad',
    appSubtitle: 'Suite Schengen & Résidence UE',
    backupAndExport: 'Sauvegarde & Données',
    aboutRule: 'Règle 90/180 & Résidence',
    addTrip: 'Ajouter un séjour',
    trip: 'Séjour',

    offlineBadge: 'Mode hors-ligne',
    onlineBadge: 'En ligne',
    updateAvailableTitle: 'Mise à jour disponible !',
    updateNowBtn: 'Mettre à jour',

    profilesTitle: 'Gérer les profils',
    addProfile: 'Ajouter un profil',
    profileNamePlaceholder: 'ex. Titre de séjour, Conjoint, Enfant',
    deleteProfile: 'Supprimer le profil',
    cannotDeleteOnlyProfile: 'Impossible de supprimer l\'unique profil.',
    myPassport: 'Mon Passeport',
    activeProfileLabel: 'Profil actif',

    profileModeLabel: 'Mode de calcul',
    modeSchengen: '🇪🇺 Visiteur Schengen (90/180)',
    modeSchengenDesc: 'Pour les touristes et courts séjours sans titre de séjour UE (max. 90 jours sur 180 jours).',
    modeResident: '🌍 Résidence UE & Fiscalité',
    modeResidentDesc:
      'Résidence fiscale paneuropéenne (≥183 jours) et suivi des absences pour les résidents dans l\'UE (France, Espagne, Allemagne, etc.).',
    homeCountryLabel: 'Pays de résidence (État membre de l\'UE)',
    taxTargetDaysLabel: 'Objectif de résidence fiscale (jours)',

    syncModalTitle: 'Synchronisation Cloudflare',
    syncActiveBadge: 'Synchronisation active',
    syncDisabledBadge: 'Stockage local hors-ligne',
    syncNowBtn: 'Synchroniser',
    syncingText: 'Synchronisation avec Cloudflare...',
    lastSyncedAt: (time) => `Dernière synchro : ${time}`,
    createSyncKeyBtn: 'Générer une clé de synchro',
    connectExistingDeviceBtn: 'Associer avec une clé existante',
    enterSyncKeyPlaceholder: 'Collez votre clé (ex. vg_...)',
    connectBtn: 'Connecter',
    pairingUrlCopied: 'Lien d\'association copié !',
    copyPairingLinkBtn: 'Copier le lien en 1 clic',
    copyKeyBtn: 'Copier la clé',
    copiedBtn: 'Copié !',
    disconnectSyncBtn: 'Déconnecter',
    autoSyncToggleTitle: 'Synchronisation automatique',
    autoSyncToggleDesc: 'Synchronisez automatiquement vos voyages vers votre base Cloudflare D1 après chaque modification.',
    syncExplainerTitle: 'Association Cloud sans mot de passe',
    syncExplainerDesc:
      'Votre clé anonyme isole vos voyages dans votre table privée Cloudflare D1. Aucun compte ni mot de passe requis.',
    syncSetupInstructionsTitle: 'Associer vos appareils en 5 secondes :',
    syncSetupInstructionsDesc:
      'Générez une clé, cliquez sur "Copier le lien en 1 clic" et ouvrez-le sur votre téléphone ou tablette.',

    referenceDate: 'Date de référence :',
    resetToday: 'Aujourd\'hui',
    overstayWarningTitle: 'Dépassement détecté !',
    overstayWarningDesc: (firstDate) =>
      `Des séjours dépassent la limite des 90/180 jours (première infraction le ${firstDate || 'inconnue'}).`,
    daysRemaining: 'Jours restants',
    of90: 'sur 90',
    daysUsed: 'Jours utilisés',
    days: 'jours',
    last180Days: 'Sur la période glissante de 180 jours',
    quotaUsage: 'Quota de 90 jours consommé',
    inSchengen: 'Actuellement dans Schengen',
    outsideSchengen: 'Actuellement hors Schengen',
    limitExhausted: 'Quota épuisé',
    stayPermitted: 'Séjour autorisé',
    entryPermitted: 'Entrée autorisée',
    continuousStayRemaining: (days) => `Encore ${days} jours continus autorisés`,
    canEnterConsecutively: (days) => `Entrée possible pour ${days} jours consécutifs`,
    recoveryTitle: 'Récupération de jours à venir :',
    daysGained: (days) => `+${days} jours`,

    residentHeaderBadge: (countryName) => `Résident UE : ${countryName}`,
    taxYearTitle: (year) => `Année fiscale et de résidence ${year}`,
    daysInCountry: (countryName) => `Jours en ${countryName}`,
    daysOutsideCountry: 'Jours à l\'étranger (Absences)',
    taxSecuredBadge: 'Résidence fiscale UE validée (≥183 jours)',
    taxNotYetSecuredBadge: 'Objectif de 183 jours en cours',
    taxRequirementMet: (target, countryName) =>
      `Condition remplie ! ≥${target} jours passés en ${countryName || 'pays de résidence'} cette année (résidence fiscale acquise).`,
    taxDaysNeeded: (needed) =>
      `Encore ${needed} jours dans votre pays de résidence pour sécuriser les 183 jours fiscaux.`,
    safeRemainingAbroad: (days) => `Absence maximale autorisée : ${days} jours`,
    taxLimitExceeded: 'Limite de 182 jours d\'absence dépassée (risque fiscal)',
    taxMilestone183: 'Seuil fiscal paneuropéen des 183 jours',
    abroadTripListTitle: 'Voyages à l\'étranger & Absences',
    logAbroadTripBtn: 'Enregistrer séjour à l\'étranger',
    abroadTripModalTitle: 'Enregistrer un séjour à l\'étranger',
    abroadTripEditModalTitle: 'Modifier le séjour à l\'étranger',
    abroadDuration: (days) => `À l\'étranger pendant ${days} jours`,
    permResidence5YearTitle: 'Résidence permanente UE (Directive 2003/109/CE)',
    permResidence5YearDesc: (used, limit) =>
      `Absence sur 5 ans : ${used} / ${limit} jours autorisés (max. 10 mois).`,
    permResidenceSafe: 'Quota de résidence permanente dans les limites',
    permResidenceWarning: 'Attention : les absences sur 5 ans dépassent 300 jours',
    singleTripViolationAlert: 'Attention : un séjour dépasse 6 mois consécutifs hors du pays.',
    switchToResidentBtn: 'Passer en mode Résident UE',
    switchToSchengenBtn: 'Passer en mode Schengen 90/180',

    // Live Trip Tracker
    liveStayTitle: 'Suivi de voyage en direct',
    currentlyAbroadLive: (countryName?: string) => `Actuellement à l'étranger : ${countryName || 'Hors du pays de résidence'}`,
    currentlyInSchengenLive: (countryName?: string) => `Actuellement dans l'espace Schengen : ${countryName || 'Espace Schengen'}`,
    dayCountSince: (day: number, date: string) => `Jour ${day} (depuis le ${date})`,
    safeDaysRemainingAbroad: (days: number) => `Solde d'absence sécurisé : ${days} jours`,
    returnedTodayBtn: "🛬 Je suis rentré(e) aujourd'hui",
    departedSchengenTodayBtn: "🛫 J'ai quitté Schengen aujourd'hui",
    pickReturnDateBtn: 'Choisir une autre date de retour...',
    pickDepartureDateBtn: 'Choisir une autre date de départ...',
    iAmLeavingNowBtn: "🛫 Je suis actuellement à l'étranger / je pars",
    iEnteredSchengenNowBtn: "🛬 Je suis entré(e) dans l'espace Schengen",
    ongoingTripBadge: 'En cours',
    ongoingCheckboxTitle: 'Voyage en cours (date de retour inconnue)',
    ongoingCheckboxSubtitle: "Comptabilise les jours en temps réel jusqu'à aujourd'hui jusqu'à votre retour",
    ongoingDynamicDurationHint: "Date ouverte — calcul dynamique jusqu'à aujourd'hui",
    destinationCountryLabel: 'Pays de destination',
    selectCountryPrompt: 'Sélectionner un pays ou saisir une note',
    returnDateModalTitle: 'Confirmer la date de retour',
    confirmReturnBtn: 'Confirmer le retour',
    presentDate: 'À ce jour',
    quickStartAbroadTitle: "Départ à l'étranger",
    quickStartAbroadDesc: "Suivez vos jours d'absence en temps réel sans date de retour fixée à l'avance.",
    quickStartSchengenTitle: "Entrée dans l'espace Schengen",
    quickStartSchengenDesc: 'Suivez votre séjour Schengen en direct sans date de sortie fixée.',
    startTrackingBtn: 'Démarrer le suivi en direct',

    tabTrips: 'Séjours',
    tabPlanner: 'Planificateur',
    tabCalendar: 'Calendrier',
    mapLabel: 'Carte des séjours et des pays visités',
    mapLoading: 'Chargement de la carte…',
    mapUnavailable: 'Impossible de charger la carte',
    mapNoRoute: 'Ajoutez des pays aux séjours pour voir votre itinéraire',
    mapPlay: 'Survoler l’itinéraire',
    mapPause: 'Pause',
    mapZoomIn: 'Agrandir',
    mapZoomOut: 'Réduire',
    mapSwitchMode: 'Basculer entre globe et carte plane',
    mapVisited: 'Visité',
    mapHome: 'Domicile',
    mapOutsideSchengen: 'Hors Schengen',
    mapUnmark: 'Retirer',
    mapClose: 'Fermer',
    mapRingHint: 'L’anneau représente les 180 derniers jours : les traits rouges sont les jours dans Schengen, le blanc la date de calcul.',
    mapDetectPrompt: 'Remplir les lieux depuis les titres',
    mapDetectTitle: 'Lieux trouvés dans les titres',
    mapDetectApply: 'Ajouter aux séjours',
    mapDetectLater: 'Plus tard',
    mapViewLabel: 'Afficher sur la carte',
    mapNow: 'Ici maintenant',
    mapRingLegend: 'Jours dans Schengen',
    homeLabel: 'Votre domicile',
    homePrompt: 'D’où partez-vous d’habitude ? À choisir une seule fois.',
    homeChange: 'Modifier',
    homeHint: 'Notez seulement le temps passé hors de chez vous. Les jours à domicile dans un pays Schengen ne sont pas comptés, ce qui n’est exact que si vous y avez un titre de séjour.',
    homeSuggest: 'Vous partez souvent d’ici. En faire votre domicile ?',
    homeSuggestYes: 'Oui, c’est chez moi',
    homeSuggestNo: 'Non',
    homeFrom: 'Départ',
    homeChoose: 'Choisir le domicile',
    tabVisited: 'Visités',
    visitedCountriesLabel: 'pays',
    visitedWorldLabel: 'du monde',
    visitedSchengenLabel: 'Schengen',
    visitedAddBtn: 'Marquer comme visité',
    visitedFromTrips: 'des séjours',
    visitedEmpty: 'Marquez le premier pays où vous êtes allé. Les pays de vos séjours apparaissent ici automatiquement.',
    visitedHint: 'Les pays marqués sans date n’ont aucun effet sur le calcul 90/180.',

    tripsHistoryTitle: 'Historique des séjours & Projets',
    noTripsTitle: 'Aucun séjour enregistré',
    noTripsDesc: 'Enregistrez vos séjours passés ou prévus pour calculer votre solde de jours.',
    addFirstTrip: 'Ajouter un premier séjour',
    loadSamples: 'Charger des exemples',
    plannedBadge: 'Prévu',
    singleDay: '1 jour',
    durationDays: (days) => `${days} jours`,
    editTrip: 'Modifier',
    deleteTrip: 'Supprimer',

    modalNewTripTitle: 'Nouveau séjour',
    modalEditTripTitle: 'Modifier le séjour',
    entryDateLabel: 'Date d\'entrée (Premier jour dans Schengen)',
    exitDateLabel: 'Date de sortie (Dernier jour dans Schengen)',
    placesLabel: 'Destination (facultatif)',
    countryPlaceholder: 'Pays',
    cityPlaceholder: 'Ville',
    addPlaceBtn: 'Ajouter un autre lieu',
    removePlaceBtn: 'Supprimer le lieu',
    schengenCountriesGroup: 'Pays Schengen',
    otherCountriesGroup: 'Autres pays',
    titleLabel: 'Titre du séjour (Optionnel)',
    titlePlaceholder: 'ex. Vacances à Rome, Conférence à Berlin',
    notesLabel: 'Notes (Optionnel)',
    notesPlaceholder: 'Vol, hôtel, accompagnants...',
    plannedCheckboxTitle: 'Marquer comme séjour prévu (futur)',
    plannedCheckboxSubtitle: 'Permet d\'anticiper votre solde sans impacter l\'historique',
    cancelBtn: 'Annuler',
    saveBtn: 'Enregistrer',
    errSelectDates: 'Veuillez sélectionner les dates d\'entrée et de sortie.',
    errExitBeforeEntry: 'La date de sortie ne peut pas précéder la date d\'entrée.',
    maxUsedDuringTrip: (used) => `Pic de consommation pendant ce séjour : ${used}/90 jours`,
    overstayAlert: 'Ce séjour entraîne un dépassement de la règle 90/180 !',
    overstayStartsFrom: (date) => `Infraction à compter du ${date}`,

    plannerModeEarliest: 'Quand puis-je partir ?',
    plannerModeCheck: 'Vérifier mes dates',
    earliestSearchTitle: 'Date d\'entrée la plus proche',
    earliestSearchDesc: 'Trouve la date la plus proche pour voyager la durée souhaitée sans infraction 90/180.',
    desiredDaysLabel: 'Combien de jours souhaitez-vous séjourner ?',
    searchFromDateLabel: 'Rechercher à partir de la date :',
    tripPossibleTitle: 'SÉJOUR ENTIÈREMENT CONFORME !',
    tripPossibleDesc: (duration) => `Durée : ${duration} jours consécutifs sans infraction à la règle 90/180.`,
    addAsPlanBtn: 'Ajouter aux séjours prévus',
    noDatesFoundTitle: (days) => `Aucune période légale de ${days} jours trouvée sur les 365 prochains jours.`,
    noDatesFoundDesc: 'Réduisez la durée ou supprimez des séjours prévus chevauchants.',
    checkDatesTitle: 'Tester des dates précises',
    checkDatesDesc: 'Simulez un séjour futur et vérifiez sa conformité avec vos séjours passés.',
    tripLegalTitle: 'Séjour conforme ! (90 jours max respectés)',
    tripViolationTitle: 'Le séjour entraîne un dépassement !',
    violationStartsFrom: (date) => `Infraction constatée le ${date}.`,
    selectValidDatesHint: 'Sélectionnez des dates d\'entrée et de sortie valides.',

    todayBtn: 'Aujourd\'hui',
    legendTrip: 'Séjour',
    legendPlan: 'Projet',
    legendOverstay: 'Dépassement (>90)',
    legendToday: 'Aujourd\'hui',
    dayDetailsInSchengen: (title) => `Dans l\'espace Schengen ${title ? `(${title})` : ''}`,
    dayDetailsOutside: 'Hors espace Schengen',
    remainingAllowance: (rem) => `Solde : ${rem} jours`,

    backupModalTitle: 'Sauvegarde & Données',
    browserPersistenceTitle: 'Protection anti-nettoyage navigateur',
    browserPersistenceActive: 'Stockage persistant activé',
    browserPersistenceStandard: 'Stockage standard',
    enablePersistenceBtn: 'Activer le stockage persistant',
    persistenceProtectedBadge: 'Protégé',
    persistenceGrantedToast: 'Stockage persistant accordé ! Vos données sont protégées contre le nettoyage automatique.',
    persistenceDeniedHint: "Le navigateur nécessite d'ajouter l'application à l'écran d'accueil pour accorder la persistance. Vos données sont déjà sécurisées localement et dans Cloud Sync.",
    fileBackupSectionTitle: 'Sauvegarde sur fichier (JSON)',
    exportFileBtn: 'Exporter la sauvegarde JSON',
    importFileBtn: 'Importer la sauvegarde JSON',
    cloudSyncTitle: 'Synchronisation Cloudflare (Base D1)',
    cloudSyncDesc:
      'Synchronisez vos voyages de façon transparente entre votre ordinateur, téléphone et tablette.',
    dangerZoneClearAll: 'Effacer tous les séjours',
    dangerZoneConfirmText: 'Voulez-vous vraiment supprimer tous les séjours de ce profil ? Action irréversible.',
    confirmClearAllBtn: 'Oui, tout supprimer',
    importSuccess: (count) => `${count} séjours importés avec succès !`,
    importError: (err) => `Erreur lors de l\'import : ${err}`,

    infoModalTitle: 'Comprendre les règles Schengen & Résidence',
    infoMainPrincipleTitle: '1. Règle Schengen 90/180 (Pour les touristes)',
    infoMainPrincipleText:
      'Les ressortissants d\'États tiers sans visa ou munis d\'un visa court séjour C peuvent séjourner au maximum 90 jours sur toute période de 180 jours glissants (Règlement UE 2016/399).',
    infoSlidingWindowTitle: '2. Résidence fiscale européenne (183 jours)',
    infoSlidingWindowText:
      'Dans tous les pays de l\'UE (France, Espagne, Allemagne, Portugal, etc.), résider au moins 183 jours par an dans son pays de résidence sécurise le statut fiscal.',
    infoKeyRulesTitle: '3. Résidence de longue durée UE (Directive 2003/109/CE) :',
    infoRule1:
      'Pour la carte de résident permanent / longue durée UE, les absences cumulées sur 5 ans ne doivent pas dépasser 10 mois (300 jours), et aucun séjour unique ne doit dépasser 6 mois consécutifs.',
    infoRule2:
      'Récupération du quota : dès qu\'un séjour dépasse 180 jours d\'ancienneté, ses jours sortent de la fenêtre de calcul.',
    infoRule3:
      'Multi-profils : gérez un profil pour votre résidence fiscale et un profil séparé pour vos proches en visite touristique.',
    infoOpenSourceBadge: 'Open-Source (Licence MIT)',

    desktopShortcutsHint: 'Raccourcis : N — nouveau séjour, Échap — fermer, 1/2/3/4 — onglets',

    // Legal Disclaimer & Footer
    disclaimerTitle: 'Avertissement juridique',
    disclaimerShort: "Cette application n'est pas un service officiel de l'Union européenne. Ce calculateur est un outil d'aide informatif et ne constitue pas un conseil juridique ou fiscal.",
    disclaimerFull: "Cette application est un outil d'aide indépendant et open-source conçu pour calculer et planifier les séjours. Elle n'est ni affiliée ni exploitée par l'Union européenne ou une autorité nationale. Les calculs ne confèrent aucun droit légal de séjour. La décision finale relative à l'entrée et à la durée de séjour appartient exclusivement aux autorités frontalières et migratoires compétentes conformément au Code frontières Schengen (Règlement UE 2016/399).",
    officialEuCalculatorLink: 'Calculateur officiel de la Commission européenne',
    allRightsReserved: 'Respect absolu de la vie privée : tous les calculs sont effectués localement sur votre appareil.',
  },

  pl: {
    appTitle: 'Naymad',
    appSubtitle: 'Pakiet Schengen i rezydentury UE',
    backupAndExport: 'Kopia zapasowa i dane',
    aboutRule: 'O zasadzie 90/180 i rezydenturze',
    addTrip: 'Dodaj wyjazd',
    trip: 'Wyjazd',

    offlineBadge: 'Tryb offline',
    onlineBadge: 'Online',
    updateAvailableTitle: 'Dostępna nowa aktualizacja!',
    updateNowBtn: 'Zaktualizuj aplikację',

    profilesTitle: 'Zarządzaj profilami',
    addProfile: 'Dodaj profil',
    profileNamePlaceholder: 'np. Karta Pobytu, Partner, Dziecko',
    deleteProfile: 'Usuń profil',
    cannotDeleteOnlyProfile: 'Nie można usunąć jedynego profilu.',
    myPassport: 'Mój Paszport',
    activeProfileLabel: 'Aktywny profil',

    profileModeLabel: 'Tryb kalkulacji',
    modeSchengen: '🇪🇺 Gość Schengen (90/180)',
    modeSchengenDesc: 'Dla turystów i gości bez rezydentury w UE (maks. 90 dni w dowolnym 180-dniowym oknie).',
    modeResident: '🌍 Rezydent UE i Podatki',
    modeResidentDesc:
      'Ogólnoeuropejska rezydentura podatkowa (≥183 dni) i kontrola nieobecności dla posiadaczy karty pobytu w UE (Niemcy, Hiszpania, Polska itp.).',
    homeCountryLabel: 'Kraj rezydentury (Państwo członkowskie UE)',
    taxTargetDaysLabel: 'Cel rezydentury podatkowej (dni)',

    syncModalTitle: 'Synchronizacja Cloudflare',
    syncActiveBadge: 'Synchronizacja aktywna',
    syncDisabledBadge: 'Lokalna pamięć offline',
    syncNowBtn: 'Synchronizuj teraz',
    syncingText: 'Synchronizowanie z Cloudflare...',
    lastSyncedAt: (time) => `Ostatnia synchronizacja: ${time}`,
    createSyncKeyBtn: 'Wygeneruj nowy klucz',
    connectExistingDeviceBtn: 'Połącz za pomocą klucza',
    enterSyncKeyPlaceholder: 'Wklej swój klucz (np. vg_...)',
    connectBtn: 'Połącz',
    pairingUrlCopied: 'Link parujący skopiowany do schowka!',
    copyPairingLinkBtn: 'Kopiuj link do szybkiego parowania',
    copyKeyBtn: 'Kopiuj klucz',
    copiedBtn: 'Skopiowano!',
    disconnectSyncBtn: 'Odłącz synchronizację',
    autoSyncToggleTitle: 'Automatyczna synchronizacja',
    autoSyncToggleDesc: 'Automatycznie zapisuj zmiany w chmurze Cloudflare D1 po każdej edycji podróży.',
    syncExplainerTitle: 'Parowanie w chmurze bez haseł',
    syncExplainerDesc:
      'Twój anonimowy klucz izoluje Twoje dane w prywatnej tabeli Cloudflare D1. Bez logowania i haseł.',
    syncSetupInstructionsTitle: 'Jak sparować urządzenia w 5 sekund:',
    syncSetupInstructionsDesc:
      'Wygeneruj klucz na tym urządzeniu, skopiuj link i otwórz go na telefonie lub tablecie.',

    referenceDate: 'Data odniesienia:',
    resetToday: 'Ustaw dzisiaj',
    overstayWarningTitle: 'Wykryto przekroczenie pobytu!',
    overstayWarningDesc: (firstDate) =>
      `Pobyty przekraczają limit reguły 90/180 (pierwsze naruszenie ${firstDate || 'nieznane'}).`,
    daysRemaining: 'Pozostałe dni',
    of90: 'z 90',
    daysUsed: 'Wykorzystane dni',
    days: 'dni',
    last180Days: 'W ruchomym oknie 180 dni',
    quotaUsage: 'Wykorzystany limit 90 dni',
    inSchengen: 'Obecnie w Schengen',
    outsideSchengen: 'Obecnie poza Schengen',
    limitExhausted: 'Limit wyczerpany',
    stayPermitted: 'Pobyt dozwolony',
    entryPermitted: 'Wjazd dozwolony',
    continuousStayRemaining: (days) => `Możesz zostać jeszcze ${days} dni bez przerwy`,
    canEnterConsecutively: (days) => `Wjazd dozwolony na ${days} kolejnych dni`,
    recoveryTitle: 'Nadchodzące odzyskiwanie limitu:',
    daysGained: (days) => `+${days} dni`,

    residentHeaderBadge: (countryName) => `Rezydent UE: ${countryName}`,
    taxYearTitle: (year) => `Rok podatkowy i pobytowy ${year}`,
    daysInCountry: (countryName) => `Dni w ${countryName}`,
    daysOutsideCountry: 'Dni za granicą (Nieobecności)',
    taxSecuredBadge: 'Rezydentura podatkowa UE zabezpieczona (≥183 dni)',
    taxNotYetSecuredBadge: 'Gromadzenie 183 dni w toku',
    taxRequirementMet: (target, countryName) =>
      `Warunek spełniony! Spędzono ≥${target} dni w ${countryName || 'kraju rezydentury'} w tym roku (rezydentura podatkowa zabezpieczona).`,
    taxDaysNeeded: (needed) =>
      `Potrzeba jeszcze ${needed} dni w kraju rezydentury, aby zabezpieczyć status 183 dni.`,
    safeRemainingAbroad: (days) => `Bezpieczny pozostały limit wyjazdów: ${days} dni`,
    taxLimitExceeded: 'Przekroczono limit 182 dni nieobecności (ryzyko utraty statusu)',
    taxMilestone183: 'Ogólnoeuropejski próg podatkowy 183 dni',
    abroadTripListTitle: 'Wyjazdy zagraniczne i nieobecności',
    logAbroadTripBtn: 'Zapisz wyjazd zagraniczny',
    abroadTripModalTitle: 'Zapisz wyjazd zagraniczny',
    abroadTripEditModalTitle: 'Edytuj wyjazd zagraniczny',
    abroadDuration: (days) => `Za granicą przez ${days} dni`,
    permResidence5YearTitle: 'Pobyt stały / Rezydent długoterminowy UE (Dyrektywa 2003/109/WE)',
    permResidence5YearDesc: (used, limit) =>
      `Nieobecności w ciągu 5 lat: ${used} z ${limit} dozwolonych dni (maks. 10 miesięcy).`,
    permResidenceSafe: 'Limit nieobecności do pobytu stałego jest bezpieczny',
    permResidenceWarning: 'Uwaga: nieobecności w ciągu 5 lat przekraczają 300 dni',
    singleTripViolationAlert: 'Uwaga: jeden z wyjazdów przekroczył 6 miesięcy ciągłej nieobecności.',
    switchToResidentBtn: 'Przełącz na Rezydent UE',
    switchToSchengenBtn: 'Przełącz na Schengen 90/180',

    // Live Trip Tracker
    liveStayTitle: 'Śledzenie podróży na żywo',
    currentlyAbroadLive: (countryName?: string) => `Obecnie za granicą: ${countryName || 'Poza krajem zamieszkania'}`,
    currentlyInSchengenLive: (countryName?: string) => `Obecnie w strefie Schengen: ${countryName || 'Strefa Schengen'}`,
    dayCountSince: (day: number, date: string) => `${day}. dzień (od ${date})`,
    safeDaysRemainingAbroad: (days: number) => `Bezpieczny pozostały limit wyjazdu: ${days} dni`,
    returnedTodayBtn: '🛬 Wróciłem(-am) dzisiaj',
    departedSchengenTodayBtn: '🛫 Opuściłem(-am) Schengen dzisiaj',
    pickReturnDateBtn: 'Wybierz inną datę powrotu...',
    pickDepartureDateBtn: 'Wybierz inną datę wyjazdu...',
    iAmLeavingNowBtn: '🛫 Jestem obecnie za granicą / wyjeżdżam',
    iEnteredSchengenNowBtn: '🛬 Wjechałem(-am) do strefy Schengen',
    ongoingTripBadge: 'W toku',
    ongoingCheckboxTitle: 'Podróż w toku (brak ustalonej daty powrotu)',
    ongoingCheckboxSubtitle: 'Liczy dni dynamicznie do dzisiaj, dopóki nie zarejestrujesz powrotu',
    ongoingDynamicDurationHint: 'Otwarty termin — dynamiczne liczenie do dzisiaj',
    destinationCountryLabel: 'Kraj docelowy',
    selectCountryPrompt: 'Wybierz kraj lub wpisz notatkę',
    returnDateModalTitle: 'Potwierdź datę powrotu',
    confirmReturnBtn: 'Potwierdź powrót',
    presentDate: 'Do chwili obecnej',
    quickStartAbroadTitle: 'Wyjazd za granicę',
    quickStartAbroadDesc: 'Śledź dni nieobecności w czasie rzeczywistym bez ustalonej wcześniej daty powrotu.',
    quickStartSchengenTitle: 'Wjazd do strefy Schengen',
    quickStartSchengenDesc: 'Śledź pobyt w Schengen w czasie rzeczywistym bez ustalonej daty wyjazdu.',
    startTrackingBtn: 'Rozpocznij śledzenie podróży',

    tabTrips: 'Wyjazdy',
    tabPlanner: 'Planer',
    tabCalendar: 'Kalendarz',
    mapLabel: 'Mapa podróży i odwiedzonych krajów',
    mapLoading: 'Ładowanie mapy…',
    mapUnavailable: 'Nie udało się wczytać mapy',
    mapNoRoute: 'Dodaj kraje do podróży, aby zobaczyć trasę',
    mapPlay: 'Przeleć trasę',
    mapPause: 'Pauza',
    mapZoomIn: 'Przybliż',
    mapZoomOut: 'Oddal',
    mapSwitchMode: 'Przełącz globus i płaską mapę',
    mapVisited: 'Odwiedzono',
    mapHome: 'Dom',
    mapOutsideSchengen: 'Poza Schengen',
    mapUnmark: 'Usuń',
    mapClose: 'Zamknij',
    mapRingHint: 'Pierścień to ostatnie 180 dni: czerwone kreski to dni w Schengen, biała to data obliczenia.',
    mapDetectPrompt: 'Uzupełnij miejsca z tytułów',
    mapDetectTitle: 'Miejsca znalezione w tytułach',
    mapDetectApply: 'Dodaj do podróży',
    mapDetectLater: 'Nie teraz',
    mapViewLabel: 'Co pokazać na mapie',
    mapNow: 'Teraz tutaj',
    mapRingLegend: 'Dni w Schengen',
    homeLabel: 'Twój dom',
    homePrompt: 'Skąd zwykle wyjeżdżasz? Wybierasz to tylko raz.',
    homeChange: 'Zmień',
    homeHint: 'Zapisuj tylko czas poza domem. Dni w domu w kraju Schengen nie są liczone, co jest poprawne tylko wtedy, gdy masz tam zezwolenie na pobyt.',
    homeSuggest: 'Zwykle lecisz stąd. Ustawić jako dom?',
    homeSuggestYes: 'Tak, to dom',
    homeSuggestNo: 'Nie',
    homeFrom: 'Skąd',
    homeChoose: 'Wybierz dom',
    tabVisited: 'Odwiedzone',
    visitedCountriesLabel: 'krajów',
    visitedWorldLabel: 'świata',
    visitedSchengenLabel: 'Schengen',
    visitedAddBtn: 'Oznacz jako odwiedzone',
    visitedFromTrips: 'z podróży',
    visitedEmpty: 'Oznacz pierwszy odwiedzony kraj. Kraje z Twoich podróży pojawią się tu same.',
    visitedHint: 'Oznaczenia bez dat nie wpływają na obliczenia 90/180.',

    tripsHistoryTitle: 'Historia wyjazdów i plany',
    noTripsTitle: 'Brak dodanych podróży',
    noTripsDesc: 'Wprowadź swoje przeszłe lub planowane podróże, aby obliczyć limit.',
    addFirstTrip: 'Dodaj pierwszą podróż',
    loadSamples: 'Załaduj przykłady',
    plannedBadge: 'Plan',
    singleDay: '1 dzień',
    durationDays: (days) => `${days} dni`,
    editTrip: 'Edytuj podróż',
    deleteTrip: 'Usuń podróż',

    modalNewTripTitle: 'Nowy wyjazd',
    modalEditTripTitle: 'Edytuj wyjazd',
    entryDateLabel: 'Data wjazdu (Pierwszy dzień w Schengen)',
    exitDateLabel: 'Data wyjazdu (Ostatni dzień w Schengen)',
    placesLabel: 'Dokąd (opcjonalnie)',
    countryPlaceholder: 'Kraj',
    cityPlaceholder: 'Miasto',
    addPlaceBtn: 'Dodaj kolejne miejsce',
    removePlaceBtn: 'Usuń miejsce',
    schengenCountriesGroup: 'Kraje Schengen',
    otherCountriesGroup: 'Inne kraje',
    titleLabel: 'Nazwa podróży (Opcjonalnie)',
    titlePlaceholder: 'np. Urlop w Rzymie, Konferencja w Berlinie',
    notesLabel: 'Notatki (Opcjonalnie)',
    notesPlaceholder: 'Numer lotu, hotel, osoby towarzyszące...',
    plannedCheckboxTitle: 'Oznacz jako podróż planowaną (przyszłą)',
    plannedCheckboxSubtitle: 'Umożliwia prognozowanie limitu bez wpływu na przeszłą historię',
    cancelBtn: 'Anuluj',
    saveBtn: 'Zapisz wyjazd',
    errSelectDates: 'Proszę wybrać datę wjazdu i wyjazdu.',
    errExitBeforeEntry: 'Data wyjazdu nie może być wcześniejsza niż data wjazdu.',
    maxUsedDuringTrip: (used) => `Szczytowe zużycie podczas tego wyjazdu: ${used}/90 dni`,
    overstayAlert: 'Ten wyjazd spowoduje przekroczenie reguły 90/180!',
    overstayStartsFrom: (date) => `Naruszenie rozpoczyna się ${date}`,

    plannerModeEarliest: 'Kiedy mogę jechać?',
    plannerModeCheck: 'Sprawdź konkretne daty',
    earliestSearchTitle: 'Najwcześniejsza dostępna data wjazdu',
    earliestSearchDesc: 'Wyszukuje najbliższą datę, od której możesz wjechać na żądany czas bez naruszenia 90/180.',
    desiredDaysLabel: 'Ile dni planujesz spędzić w podróży?',
    searchFromDateLabel: 'Szukaj od daty:',
    tripPossibleTitle: 'WYJAZD CAŁKOWICIE ZGODNY Z PRZEPISAMI!',
    tripPossibleDesc: (duration) => `Czas trwania: ${duration} kolejnych dni bez naruszenia reguły 90/180.`,
    addAsPlanBtn: 'Dodaj do zaplanowanych',
    noDatesFoundTitle: (days) => `Nie znaleziono legalnego terminu na ${days} dni w ciągu najbliższych 365 dni.`,
    noDatesFoundDesc: 'Spróbuj skrócić czas pobytu lub usunąć nakładające się plany.',
    checkDatesTitle: 'Sprawdź planowane daty',
    checkDatesDesc: 'Przeprowadź symulację podróży w wybranych datach.',
    tripLegalTitle: 'Wyjazd dozwolony! (Limit do 90 dni zachowany)',
    tripViolationTitle: 'Wyjazd spowoduje przekroczenie limitu!',
    violationStartsFrom: (date) => `Przekroczenie nastąpi w dniu ${date}.`,
    selectValidDatesHint: 'Wybierz poprawne daty wjazdu i wyjazdu.',

    todayBtn: 'Dzisiaj',
    legendTrip: 'Pobyt',
    legendPlan: 'Plan',
    legendOverstay: 'Przekroczenie (>90)',
    legendToday: 'Dzisiaj',
    dayDetailsInSchengen: (title) => `W strefie Schengen ${title ? `(${title})` : ''}`,
    dayDetailsOutside: 'Poza strefą Schengen',
    remainingAllowance: (rem) => `Pozostało: ${rem} dni`,

    backupModalTitle: 'Kopia zapasowa i zarządzanie danymi',
    browserPersistenceTitle: 'Ochrona pamięci przeglądarki',
    browserPersistenceActive: 'Trwała pamięć włączona',
    browserPersistenceStandard: 'Pamięć standardowa',
    enablePersistenceBtn: 'Włącz trwałą pamięć',
    persistenceProtectedBadge: 'Chronione',
    persistenceGrantedToast: 'Trwała pamięć przyznana! Twoje dane są chronione przed automatycznym usunięciem.',
    persistenceDeniedHint: 'Przeglądarka wymaga dodania aplikacji do ekranu głównego przed przyznaniem trwałej pamięci. Twoje podróże są już bezpieczne w pamięci lokalnej i Cloud Sync.',
    fileBackupSectionTitle: 'Kopia w pliku (JSON)',
    exportFileBtn: 'Eksportuj kopię JSON',
    importFileBtn: 'Importuj kopię JSON',
    cloudSyncTitle: 'Synchronizacja w chmurze (Cloudflare D1)',
    cloudSyncDesc:
      'Połącz anonimową synchronizację, aby mieć natychmiastowy dostęp do swoich podróży na każdym urządzeniu.',
    dangerZoneClearAll: 'Wyczyść wszystkie podróże',
    dangerZoneConfirmText: 'Czy na pewno chcesz usunąć wszystkie wyjazdy w tym profilu? Operacja jest nieodwracalna.',
    confirmClearAllBtn: 'Tak, usuń wszystko',
    importSuccess: (count) => `Pomyślnie zaimportowano ${count} podróży!`,
    importError: (err) => `Błąd importu: ${err}`,

    infoModalTitle: 'Jak działają przepisy Schengen i rezydentury?',
    infoMainPrincipleTitle: '1. Reguła Schengen 90/180 (Dla gości)',
    infoMainPrincipleText:
      'Obywatele państw trzecich w ruchu bezwizowym lub z wizą krótkoterminową C mogą przebywać w strefie Schengen maksymalnie 90 dni w dowolnym 180-dniowym ruchomym oknie (Rozporządzenie UE 2016/399).',
    infoSlidingWindowTitle: '2. Ogólnoeuropejska rezydentura podatkowa (183 dni)',
    infoSlidingWindowText:
      'We wszystkich krajach UE pobyt przez co najmniej 183 dni w roku kalendarzowym w kraju rezydentury gwarantuje status podatkowy i brak problemów z urzędami.',
    infoKeyRulesTitle: '3. Pobyt stały / Rezydent długoterminowy UE (Dyrektywa 2003/109/WE):',
    infoRule1:
      'W przypadku ubiegania się o pobyt stały łączna nieobecność w ciągu 5 lat nie może przekroczyć 10 miesięcy (300 dni), a żaden pojedynczy wyjazd nie może trwać dłużej niż 6 miesięcy.',
    infoRule2:
      'Odzyskiwanie limitu: w miarę upływu 180 dni od dawnej podróży dni te wypadają z ruchomego okna kalkulacji.',
    infoRule3:
      'Wiele profili: możesz prowadzić jeden profil dla swojej rezydentury UE, a inny dla turystycznych podróży członków rodziny.',
    infoOpenSourceBadge: 'Open-Source (Licencja MIT)',

    desktopShortcutsHint: 'Skróty: N — nowa podróż, Esc — zamknij, 1/2/3/4 — zakładki',

    // Legal Disclaimer & Footer
    disclaimerTitle: 'Zastrzeżenie prawne',
    disclaimerShort: 'Aplikacja nie jest oficjalnym źródłem organów Unii Europejskiej. Kalkulator ma charakter wyłącznie informacyjny i nie stanowi porady prawnej ani podatkowej.',
    disclaimerFull: 'Aplikacja jest niezależnym narzędziem open-source pomagającym w planowaniu i obliczaniu dni pobytu. Nie jest powiązana z instytucjami Unii Europejskiej ani organami rządowymi. Wyniki obliczeń nie stanowią prawnego tytułu do pobytu ani statusu rezydencji podatkowej. Ostateczną decyzję o wjeździe i dopuszczalnym okresie pobytu podejmują wyłącznie funkcjonariusze straży granicznej zgodnie z Kodeksem Granicznym Schengen (Rozporządzenie UE 2016/399).',
    officialEuCalculatorLink: 'Oficjalny kalkulator Komisji Europejskiej',
    allRightsReserved: 'Prywatność na pierwszym miejscu: wszystkie obliczenia odbywają się lokalnie na Twoim urządzeniu.',
  },

  uk: {
    appTitle: 'Naymad',
    appSubtitle: 'Шенген та облік резидентства ЄС',
    backupAndExport: 'Резервне копіювання та дані',
    aboutRule: 'Про правило 90/180 та резидентство',
    addTrip: 'Додати поїздку',
    trip: 'Поїздка',

    offlineBadge: 'Офлайн режим',
    onlineBadge: 'Онлайн',
    updateAvailableTitle: 'Доступне оновлення!',
    updateNowBtn: 'Оновити застосунок',

    profilesTitle: 'Керування профілями',
    addProfile: 'Додати профіль',
    profileNamePlaceholder: 'Наприклад: Мій TIE / Blue Card, Дружина, Дитина',
    deleteProfile: 'Видалити профіль',
    cannotDeleteOnlyProfile: 'Неможливо видалити єдиний профіль.',
    myPassport: 'Мій паспорт',
    activeProfileLabel: 'Активний профіль',

    profileModeLabel: 'Режим розрахунку',
    modeSchengen: '🇪🇺 Гість Шенгену (90/180)',
    modeSchengenDesc: 'Для туристів та короткострокових поїздок без посвідки на проживання в ЄС (максимум 90 днів за 180-денний період).',
    modeResident: '🌍 Резидент ЄС та податки',
    modeResidentDesc:
      'Загальноєвропейське податкове резидентство (≥183 днів) та ліміти виїздів для власників ВНЖ/TIE/Blue Card у будь-якій країні ЄС (Німеччина, Іспанія, Франція тощо).',
    homeCountryLabel: 'Країна проживання (держава ЄС)',
    taxTargetDaysLabel: 'Цільова кількість днів для податкового статусу',

    syncModalTitle: 'Хмарна синхронізація Cloudflare',
    syncActiveBadge: 'Синхронізація активна',
    syncDisabledBadge: 'Локальне сховище',
    syncNowBtn: 'Синхронізувати',
    syncingText: 'Синхронізація з Cloudflare...',
    lastSyncedAt: (time) => `Синхронізовано: ${time}`,
    createSyncKeyBtn: 'Створити ключ синхронізації',
    connectExistingDeviceBtn: 'Підключити наявний ключ',
    enterSyncKeyPlaceholder: 'Вставте ваш ключ синхронізації (наприклад, vg_...)',
    connectBtn: 'Підключити',
    pairingUrlCopied: 'Посилання для підключення скопійовано!',
    copyPairingLinkBtn: 'Скопіювати посилання для підключення',
    copyKeyBtn: 'Скопіювати ключ',
    copiedBtn: 'Скопійовано!',
    disconnectSyncBtn: 'Вимкнути синхронізацію',
    autoSyncToggleTitle: 'Автоматична синхронізація',
    autoSyncToggleDesc: 'Автоматично надсилати зміни до вашої бази даних Cloudflare D1 під час додавання чи редагування поїздок.',
    syncExplainerTitle: 'Підключення пристроїв без паролів',
    syncExplainerDesc:
      'Ваш унікальний секретний ключ ізолює дані у вашій особистій таблиці Cloudflare D1. Реєстрація та паролі не потрібні.',
    syncSetupInstructionsTitle: 'Як підключити другий пристрій за 5 секунд:',
    syncSetupInstructionsDesc:
      'Натисніть "Скопіювати посилання для підключення" та відкрийте його на телефоні або планшеті. Усі поїздки миттєво підтягнуться.',

    referenceDate: 'Дата розрахунку:',
    resetToday: 'Скинути на сьогодні',
    overstayWarningTitle: 'Виявлено оверстей!',
    overstayWarningDesc: (firstDate) =>
      `У поїздках є перевищення правила 90/180 (перше порушення: ${firstDate || 'невідомо'}).`,
    daysRemaining: 'Залишилося днів',
    of90: 'з 90',
    daysUsed: 'Використано',
    days: 'дн.',
    last180Days: 'У поточному вікні 180 днів',
    quotaUsage: 'Використано від 90-денного ліміту',
    inSchengen: 'Зараз у зоні Шенгену',
    outsideSchengen: 'Зараз поза зоною Шенгену',
    limitExhausted: 'Ліміт вичерпано',
    stayPermitted: 'Перебування дозволено',
    entryPermitted: 'Вʼїзд дозволено',
    continuousStayRemaining: (days) => `Можна безперервно перебувати ще ${days} дн.`,
    canEnterConsecutively: (days) => `Можна вʼїхати на ${days} днів поспіль`,
    recoveryTitle: 'Найближчі дні повернення ліміту:',
    daysGained: (days) => `+${days} дн.`,

    residentHeaderBadge: (countryName) => `Резидент ЄС: ${countryName}`,
    taxYearTitle: (year) => `Податковий та міграційний рік ${year}`,
    daysInCountry: (countryName) => `Днів у країні проживання (${countryName})`,
    daysOutsideCountry: 'Днів за кордоном (виїзди)',
    taxSecuredBadge: 'Податковий статус ЄС підтверджено (≥183 дн.)',
    taxNotYetSecuredBadge: 'Набір днів до 183 у процесі',
    taxRequirementMet: (target, countryName) =>
      `Умову виконано! Проведено ≥${target} днів у ${countryName || 'країні проживання'} цього року (податковий статус ЄС підтверджено).`,
    taxDaysNeeded: (needed) =>
      `Потрібно провести ще ${needed} дн. у країні проживання для закріплення 183-денного статусу ЄС.`,
    safeRemainingAbroad: (days) => `Залишилося безпечних днів виїзду: ${days} дн.`,
    taxLimitExceeded: 'Перевищено ліміт відсутності (182 дні) — ризик для податкового статусу',
    taxMilestone183: 'Загальноєвропейський податковий поріг 183 днів',
    abroadTripListTitle: 'Виїзди за кордон та відсутність',
    logAbroadTripBtn: 'Записати виїзд',
    abroadTripModalTitle: 'Записати виїзд за кордон',
    abroadTripEditModalTitle: 'Редагувати виїзд',
    abroadDuration: (days) => `За кордоном ${days} дн.`,
    permResidence5YearTitle: 'ПМП ЄС (Директива 2003/109/EC — Larga Duración / Niederlassung)',
    permResidence5YearDesc: (used, limit) =>
      `Виїздів за останні 5 років: ${used} з ${limit} дозволених днів (максимум 10 місяців).`,
    permResidenceSafe: 'Квота відсутності для ПМП у відмінному стані',
    permResidenceWarning: 'Увага: виїзди за 5 років перевищують ліміт 300 днів',
    singleTripViolationAlert: 'Увага: один із виїздів тривав понад 6 місяців безперервно.',
    switchToResidentBtn: 'Перемкнути на Резидент ЄС',
    switchToSchengenBtn: 'Перемкнути на Шенген 90/180',

    // Live Trip Tracker
    liveStayTitle: 'Трекер поточної поїздки',
    currentlyAbroadLive: (countryName?: string) => `Зараз за кордоном: ${countryName || 'За межами країни'}`,
    currentlyInSchengenLive: (countryName?: string) => `Зараз у Шенгені: ${countryName || 'Шенгенська зона'}`,
    dayCountSince: (day: number, date: string) => `${day}-й день (з ${date})`,
    safeDaysRemainingAbroad: (days: number) => `Безпечний залишок виїзду: ${days} дн.`,
    returnedTodayBtn: '🛬 Я повернувся сьогодні',
    departedSchengenTodayBtn: '🛫 Я виїхав сьогодні',
    pickReturnDateBtn: 'Вказати іншу дату повернення...',
    pickDepartureDateBtn: 'Вказати іншу дату виїзду...',
    iAmLeavingNowBtn: '🛫 Я зараз за кордоном / виїхати',
    iEnteredSchengenNowBtn: '🛬 Я вʼїхав у Шенген / перебуваю тут',
    ongoingTripBadge: 'Поточна',
    ongoingCheckboxTitle: 'Поточна поїздка (дата повернення невідома)',
    ongoingCheckboxSubtitle: 'Рахує дні в реальному часі до сьогодні, доки ви не відмітите повернення',
    ongoingDynamicDurationHint: 'Відкрита дата — рахується динамічно по сьогоднішній день',
    destinationCountryLabel: 'Країна перебування',
    selectCountryPrompt: 'Оберіть країну або введіть назву',
    returnDateModalTitle: 'Підтвердити дату повернення',
    confirmReturnBtn: 'Підтвердити повернення',
    presentDate: 'По сьогодні',
    quickStartAbroadTitle: 'Виїзд за кордон',
    quickStartAbroadDesc: 'Рахуйте дні відсутності в реальному часі, навіть якщо дата повернення ще не визначена.',
    quickStartSchengenTitle: 'Вʼїзд до Шенгенської зони',
    quickStartSchengenDesc: 'Відстежуйте дні перебування в Шенгені в реальному часі без фіксованої дати виїзду.',
    startTrackingBtn: 'Почати відстеження поїздки',

    tabTrips: 'Поїздки',
    tabPlanner: 'Планувальник',
    tabCalendar: 'Календар',
    mapLabel: 'Карта поїздок і відвіданих країн',
    mapLoading: 'Завантаження карти…',
    mapUnavailable: 'Не вдалося завантажити карту',
    mapNoRoute: 'Додайте країни до поїздок, щоб побачити маршрут',
    mapPlay: 'Пролетіти маршрут',
    mapPause: 'Пауза',
    mapZoomIn: 'Наблизити',
    mapZoomOut: 'Віддалити',
    mapSwitchMode: 'Перемкнути глобус і пласку карту',
    mapVisited: 'Відвідано',
    mapHome: 'Дім',
    mapOutsideSchengen: 'Поза Шенгеном',
    mapUnmark: 'Прибрати',
    mapClose: 'Закрити',
    mapRingHint: 'Кільце показує останні 180 днів: червоні поділки це дні в Шенгені, біла це дата розрахунку.',
    mapDetectPrompt: 'Заповнити місця з назв поїздок',
    mapDetectTitle: 'Місця, знайдені в назвах',
    mapDetectApply: 'Додати до поїздок',
    mapDetectLater: 'Не зараз',
    mapViewLabel: 'Що показувати на карті',
    mapNow: 'Зараз тут',
    mapRingLegend: 'Дні в Шенгені',
    homeLabel: 'Ваш дім',
    homePrompt: 'Звідки ви зазвичай вирушаєте? Це обирають один раз.',
    homeChange: 'Змінити',
    homeHint: 'Записуйте лише час поза домом. Дні вдома в країні Шенгену не рахуються, і це правильно, лише якщо у вас є там дозвіл на проживання.',
    homeSuggest: 'Ви зазвичай вилітаєте звідси. Зробити домом?',
    homeSuggestYes: 'Так, це дім',
    homeSuggestNo: 'Ні',
    homeFrom: 'Звідки',
    homeChoose: 'Вибрати дім',
    tabVisited: 'Відвідане',
    visitedCountriesLabel: 'країн',
    visitedWorldLabel: 'світу',
    visitedSchengenLabel: 'Шенген',
    visitedAddBtn: 'Позначити',
    visitedFromTrips: 'з поїздок',
    visitedEmpty: 'Позначте першу країну, де ви були. Країни з ваших поїздок зʼявляться тут самі.',
    visitedHint: 'Позначки без дат не впливають на розрахунок 90/180.',

    tripsHistoryTitle: 'Історія та плани поїздок',
    noTripsTitle: 'Поїздок поки не додано',
    noTripsDesc: 'Внесіть ваші минулі поїздки або заплануйте майбутні для розрахунку залишку днів.',
    addFirstTrip: 'Додати першу поїздку',
    loadSamples: 'Завантажити приклади поїздок',
    plannedBadge: 'План',
    singleDay: '1 день',
    durationDays: (days) => `${days} дн.`,
    editTrip: 'Редагувати поїздку',
    deleteTrip: 'Видалити поїздку',

    modalNewTripTitle: 'Нова поїздка',
    modalEditTripTitle: 'Редагувати поїздку',
    entryDateLabel: 'Дата вʼїзду (перший день у Шенгені)',
    exitDateLabel: 'Дата виїзду (останній день у Шенгені)',
    placesLabel: 'Куди (необовʼязково)',
    countryPlaceholder: 'Країна',
    cityPlaceholder: 'Місто',
    addPlaceBtn: 'Додати ще місце',
    removePlaceBtn: 'Прибрати місце',
    schengenCountriesGroup: 'Країни Шенгену',
    otherCountriesGroup: 'Інші країни',
    titleLabel: 'Назва поїздки (необовʼязково)',
    titlePlaceholder: 'Наприклад: Відпустка в Римі, Конференція в Берліні',
    notesLabel: 'Нотатки (необовʼязково)',
    notesPlaceholder: 'Номер рейсу, готель, попутники...',
    plannedCheckboxTitle: 'Запланована (майбутня) поїздка',
    plannedCheckboxSubtitle: 'Дозволяє спрогнозувати баланс днів без впливу на минулу історію',
    cancelBtn: 'Скасувати',
    saveBtn: 'Зберегти поїздку',
    errSelectDates: 'Будь ласка, вкажіть дати вʼїзду та виїзду.',
    errExitBeforeEntry: 'Дата виїзду не може бути раніше дати вʼїзду.',
    maxUsedDuringTrip: (used) => `Пікове використання квоти за поїздку: ${used}/90 днів`,
    overstayAlert: 'Ця поїздка призведе до порушення правила 90/180!',
    overstayStartsFrom: (date) => `Порушення почнеться з ${date}`,

    plannerModeEarliest: 'Коли можна їхати?',
    plannerModeCheck: 'Перевірити дати',
    earliestSearchTitle: 'Найближча дата вʼїзду',
    earliestSearchDesc: 'Знаходить найранішу дату, коли можна вʼїхати на бажаний термін без порушення правила 90/180.',
    desiredDaysLabel: 'Скільки днів плануєте провести в поїздці?',
    searchFromDateLabel: 'Шукати починаючи з дати:',
    tripPossibleTitle: 'ПОЇЗДКА ПОВНІСТЮ ДОЗВОЛЕНА!',
    tripPossibleDesc: (duration) => `Тривалість: ${duration} дн. поспіль без порушення правила 90/180.`,
    addAsPlanBtn: 'Додати до планів',
    noDatesFoundTitle: (days) => `Не знайдено доступних дат на ${days} дн. у найближчі 365 днів.`,
    noDatesFoundDesc: 'Спробуйте зменшити термін поїздки або скоригувати плани, що перетинаються.',
    checkDatesTitle: 'Перевірити конкретні дати',
    checkDatesDesc: 'Смоделюйте поїздку у вказані дати та перевірте відповідність правилу 90/180.',
    tripLegalTitle: 'Поїздка легальна! (Ліміт до 90 днів дотримано)',
    tripViolationTitle: 'Поїздка призведе до перевищення ліміту!',
    violationStartsFrom: (date) => `Перевищення ліміту починається з дати ${date}.`,
    selectValidDatesHint: 'Оберіть коректні дати (виїзд пізніше або дорівнює вʼїзду)',

    todayBtn: 'Сьогодні',
    legendTrip: 'Поїздка',
    legendPlan: 'План',
    legendOverstay: 'Оверстей (>90)',
    legendToday: 'Сьогодні',
    dayDetailsInSchengen: (title) => `У зоні Шенгену ${title ? `(${title})` : ''}`,
    dayDetailsOutside: 'Поза зоною Шенгену',
    remainingAllowance: (rem) => `Залишок: ${rem} дн.`,

    backupModalTitle: 'Резервне копіювання та дані',
    browserPersistenceTitle: 'Захист від очищення браузером',
    browserPersistenceActive: 'Увімкнено (Persistent Storage)',
    browserPersistenceStandard: 'Стандартний кеш',
    enablePersistenceBtn: 'Закріпити в памʼяті',
    persistenceProtectedBadge: 'Захищено',
    persistenceGrantedToast: 'Захист увімкнено! Браузер не видалить ваші дані під час автоматичного очищення кешу.',
    persistenceDeniedHint:
      'Браузер вимагає додати застосунок на екран «Початок» (PWA) або в закладки для безстрокового закріплення. Ваші дані вже надійно збережені в локальній базі та Cloud Sync.',
    fileBackupSectionTitle: 'Файловий бекап (JSON)',
    exportFileBtn: 'Експорт у файл',
    importFileBtn: 'Імпорт із файлу',
    cloudSyncTitle: 'Хмарна синхронізація (Cloudflare D1)',
    cloudSyncDesc:
      'Ви зможете підключити синхронізацію зі своїм акаунтом Cloudflare Workers + D1 для миттєвого доступу до поїздок на будь-яких пристроях.',
    dangerZoneClearAll: 'Очистити всю базу поїздок',
    dangerZoneConfirmText: 'Видалити абсолютно всі поїздки? Цю дію неможливо скасувати.',
    confirmClearAllBtn: 'Так, видалити все',
    importSuccess: (count) => `Успішно імпортовано ${count} поїздок!`,
    importError: (err) => `Помилка імпорту: ${err}`,

    infoModalTitle: 'Як працюють правила Шенгену та резидентства ЄС?',
    infoMainPrincipleTitle: '1. Правило Шенгену 90/180 (для гостей та туристів)',
    infoMainPrincipleText:
      'Громадяни країн із безвізовим режимом або власники короткострокових віз категорії C можуть перебувати в країнах Шенгенської угоди максимум 90 днів протягом будь-якого 180-денного ковзного періоду (Регламент ЄС 2016/399).',
    infoSlidingWindowTitle: '2. Загальноєвропейське податкове резидентство (183 дні)',
    infoSlidingWindowText:
      'У всіх країнах ЄС (Німеччина, Іспанія, Португалія, Франція, Італія тощо) проживання щонайменше 183 дні в календарному році в країні резидентства гарантує податковий статус та відсутність претензій з боку податкових органів (Finanzamt / Hacienda тощо).',
    infoKeyRulesTitle: '3. ПМП ЄС (Директива 2003/109/EC):',
    infoRule1:
      'Для безстрокового ПМП (Larga Duración / Niederlassungserlaubnis / Daueraufenthalt-EU) сумарна відсутність у країні за 5 років не повинна перевищувати 10 місяців (300 днів), і жоден виїзд не має тривати довше 6 місяців поспіль.',
    infoRule2:
      'Повернення днів у Шенгені: коли минає 180 днів з моменту давньої туристичної поїздки, ці дні «згорають» із розрахунку, звільняючи ваш ліміт.',
    infoRule3:
      'Окремі профілі: у нашому застосунку ви можете створити один профіль для своєї посвідки на проживання/Автономо в будь-якій країні ЄС, а інший — для туристичного шенгенського паспорта родичів.',
    infoOpenSourceBadge: 'Open-Source (MIT License)',

    desktopShortcutsHint: 'Гарячі клавіші: N — нова поїздка, Esc — закрити, 1/2/3/4 — вкладки',

    // Legal Disclaimer & Footer
    disclaimerTitle: 'Правове застереження',
    disclaimerShort: 'Не є офіційним державним ресурсом органів ЄС. Калькулятор має виключно інформаційний характер і не замінює юридичну або податкову консультацію.',
    disclaimerFull: 'Цей застосунок є незалежним інструментом із відкритим вихідним кодом для персонального розрахунку та планування поїздок. Сервіс не повʼязаний з інституціями Європейського Союзу або державними органами країн-членів. Результати розрахунку не надають автоматичного права на перебування чи податкового статусу. Остаточне рішення про вʼїзд, виїзд та дотримання візового режиму приймається виключно співробітниками прикордонного контролю та міграційних служб відповідно до Шенгенського кодексу про кордони (EU Regulation 2016/399).',
    officialEuCalculatorLink: 'Офіційний калькулятор Єврокомісії',
    allRightsReserved: 'Конфіденційність понад усе: усі розрахунки виконуються на вашому пристрої.',
  },
};
