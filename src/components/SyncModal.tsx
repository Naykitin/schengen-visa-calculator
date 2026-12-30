import React, { useState, useEffect, useRef } from 'react'
import {
  AlertCircle,
  Check,
  Cloud,
  Copy,
  Key,
  Link,
  Power,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import type { TranslationDictionary } from '../lib/i18n'
import type { SyncErrorCode } from '../lib/sync'
import { buildPairingUrl, readSyncKey } from '../lib/sync'
import { QrCode } from './QrCode'
import { triggerHaptic } from '../lib/haptics'

interface SyncModalProps {
  isOpen: boolean
  syncKey: string | null
  autoSync: boolean
  lastSyncTime: number | null
  isSyncing: boolean
  syncError: SyncErrorCode | null
  /** Key from an opened pairing link, waiting for a yes */
  pendingKey: string | null
  t: TranslationDictionary
  onClose: () => void
  onEnableNewSyncKey: () => void
  onConnectSyncKey: (key: string) => void
  onToggleAutoSync: (enabled: boolean) => void
  onManualSync: () => void
  onDisconnectSync: () => void
  onDeleteCloudData: () => void
  onDeclinePending: () => void
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  syncKey,
  autoSync,
  lastSyncTime,
  isSyncing,
  syncError,
  pendingKey,
  t,
  onClose,
  onEnableNewSyncKey,
  onConnectSyncKey,
  onToggleAutoSync,
  onManualSync,
  onDisconnectSync,
  onDeleteCloudData,
  onDeclinePending,
}) => {
  const [inputKey, setInputKey] = useState('')
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const failedAttemptsRef = useRef<number>(0)
  const lastSubmitTimeRef = useRef<number>(0)

  // Trigger anti-bruteforce cooldown on consecutive failed attempts
  useEffect(() => {
    if (syncError) {
      failedAttemptsRef.current += 1
      const count = failedAttemptsRef.current
      if (count >= 3) {
        // 5s on 3 fails, 10s on 4 fails, 30s on 5+ fails
        const waitTime = count === 3 ? 5 : count === 4 ? 10 : 30
        setCooldown(waitTime)
      }
    }
  }, [syncError])

  // Reset failure count on successful sync key connection
  useEffect(() => {
    if (syncKey) {
      failedAttemptsRef.current = 0
      setCooldown(0)
    }
  }, [syncKey])

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return
    const interval = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [cooldown])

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

  if (!isOpen) return null

  const handleCopyKey = () => {
    if (!syncKey) return
    navigator.clipboard.writeText(syncKey)
    triggerHaptic('light')
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  const handleCopyPairingLink = () => {
    if (!syncKey) return
    const url = buildPairingUrl(syncKey)
    navigator.clipboard.writeText(url)
    triggerHaptic('light')
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleKeyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputKey(readSyncKey(e.target.value.trim()))
    setValidationError(null)
  }

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault()
    if (cooldown > 0 || isSyncing) return

    // Debounce rapid submits (1500ms minimum interval)
    const now = Date.now()
    if (now - lastSubmitTimeRef.current < 1500) {
      return
    }
    lastSubmitTimeRef.current = now

    const key = inputKey.trim()
    if (key.length < 10) {
      setValidationError(t.syncKeyTooShort)
      triggerHaptic('error')
      return
    }

    onConnectSyncKey(key)
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl relative max-h-[85dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-slide-up sm:animate-fade-in z-10">
        <div className="w-10 h-1.5 bg-slate-700/80 rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{t.syncModalTitle}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t.mapClose}
            className="w-11 h-11 -mr-2 flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors shrink-0 ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 overscroll-contain space-y-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))]">
          {syncError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {t.syncErrors[syncError]}
            </div>
          )}

          {pendingKey ? (
            <div className="space-y-4">
              <h4 className="text-base font-bold text-white">{t.syncConnectTitle}</h4>
              <p className="text-sm text-slate-300 leading-relaxed">{t.syncConnectDesc}</p>
              {syncKey && <p className="text-sm text-amber-200">{t.syncConnectReplaces}</p>}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={onDeclinePending} className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100">
                  {t.cancelBtn}
                </button>
                <button
                  onClick={() => onConnectSyncKey(pendingKey)}
                  disabled={isSyncing}
                  className="min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-bold text-white"
                >
                  {isSyncing ? t.syncingText : t.connectBtn}
                </button>
              </div>
            </div>
          ) : (
          <>
          {/* Sync Status Badge */}
          <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 relative">
              {syncKey && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  syncKey ? 'bg-emerald-500' : 'bg-slate-500'
                }`}
              />
            </span>
            <div>
              <span className="text-xs font-bold text-slate-200 block">
                {syncKey ? t.syncActiveBadge : t.syncDisabledBadge}
              </span>
              <span className="text-[11px] text-slate-400">
                {syncKey && lastSyncTime
                  ? t.lastSyncedAt(new Date(lastSyncTime).toLocaleTimeString())
                  : syncKey
                  ? t.syncReady
                  : t.syncOnlyHere}
              </span>
            </div>
          </div>

          {syncKey && (
            <button
              onClick={onManualSync}
              disabled={isSyncing}
              className="flex items-center gap-1.5 bg-blue-600/80 hover:bg-blue-600 text-white text-xs font-semibold px-3 min-h-[44px] rounded-xl shrink-0 transition-all disabled:opacity-50 active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? t.syncingText : t.syncNowBtn}</span>
            </button>
          )}
        </div>

        {/* Main Content: If Sync is ACTIVE */}
        {syncKey ? (
          <div className="space-y-4 mt-4">
            {/* Sync Key Box */}
            <div className="p-3.5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  {t.syncKeyLabel}
                </span>
                <button
                  onClick={handleCopyKey}
                  className="text-blue-400 hover:text-blue-300 font-semibold text-[11px] flex items-center gap-1 min-h-[44px]"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey ? t.copiedBtn : t.copyKeyBtn}
                </button>
              </div>

              <code className="block p-2 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-mono text-xs select-all break-all">
                {syncKey}
              </code>
            </div>

            {/* Quick Pairing Link */}
            <div className="p-3.5 bg-gradient-to-br from-indigo-950/30 to-blue-950/20 border border-indigo-500/20 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <Link className="w-4 h-4 text-indigo-400" />
                  {t.syncPairTitle}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {t.syncPairDesc}
              </p>
              <figure className="flex flex-col items-center gap-2 py-2">
                <QrCode text={buildPairingUrl(syncKey)} label={t.syncQrHint} />
                <figcaption className="text-xs text-slate-300 text-center">{t.syncQrHint}</figcaption>
              </figure>
              <button
                onClick={handleCopyPairingLink}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/30 active:scale-95 transition-all min-h-[44px]"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? t.pairingUrlCopied : t.copyPairingLinkBtn}
              </button>
              <p className="text-[11px] text-slate-400 leading-relaxed">{t.syncAppHint}</p>
            </div>

            {/* Auto-Sync Toggle */}
            <label className="flex items-center gap-3 p-3 bg-slate-950/60 border border-slate-800 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => onToggleAutoSync(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-0"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-200 block">{t.autoSyncToggleTitle}</span>
                <span className="text-slate-500 text-[11px]">{t.autoSyncToggleDesc}</span>
              </div>
            </label>

            {/* Disconnect Button */}
            <div className="pt-2 border-t border-slate-800/80">
              <button
                onClick={onDisconnectSync}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1.5 transition-colors min-h-[44px]"
              >
                <Power className="w-3.5 h-3.5" />
                {t.disconnectSyncBtn}
              </button>
              {confirmDelete ? (
                <div className="mt-1 p-3 bg-rose-950/30 border border-rose-500/30 rounded-2xl space-y-2">
                  <p className="text-xs text-rose-200">{t.syncDeleteConfirm}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setConfirmDelete(false)} className="min-h-[44px] rounded-xl bg-slate-800 text-xs font-semibold text-slate-200">
                      {t.cancelBtn}
                    </button>
                    <button
                      onClick={onDeleteCloudData}
                      disabled={isSyncing}
                      className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-bold text-white px-2"
                    >
                      {t.syncDeleteBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1.5 transition-colors min-h-[44px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.syncDeleteBtn}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* If Sync is NOT ACTIVE */
          <div className="space-y-4 mt-4">
            <div className="p-4 bg-gradient-to-br from-indigo-950/20 to-blue-950/20 border border-indigo-500/20 rounded-2xl space-y-1.5">
              <h4 className="text-xs font-bold text-indigo-300">{t.syncExplainerTitle}</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t.syncExplainerDesc}
              </p>
            </div>

            {/* Option A: Create New Sync Key */}
            <button
              onClick={onEnableNewSyncKey}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-2xl shadow-lg shadow-blue-600/30 active:scale-95 transition-all min-h-[44px]"
            >
              <Key className="w-4 h-4" />
              {t.createSyncKeyBtn}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-800" />
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
                {t.orLabel}
              </span>
              <div className="flex-1 h-px bg-slate-800" />
            </div>

            {/* Option B: Connect Existing Sync Key */}
            <form onSubmit={handleConnect} className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">
                  {t.connectExistingDeviceBtn}
                </label>
                {cooldown > 0 && (
                  <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1 animate-pulse">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {cooldown}
                  </span>
                )}
              </div>

              {validationError && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] flex items-center gap-1.5 animate-fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={cooldown > 0 || isSyncing}
                  placeholder={t.enterSyncKeyPlaceholder}
                  value={inputKey}
                  onChange={handleKeyInputChange}
                  aria-label={t.connectExistingDeviceBtn}
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-800 disabled:opacity-50 rounded-xl px-3 py-2 text-base sm:text-xs text-slate-100 placeholder:text-slate-600 font-mono focus:outline-none focus:border-blue-500 min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={!inputKey.trim() || inputKey.length < 10 || isSyncing || cooldown > 0}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl border border-blue-500/30 disabled:border-slate-700 transition-all min-h-[44px] flex items-center justify-center gap-1.5 shrink-0"
                >
                  {isSyncing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>...</span>
                    </>
                  ) : cooldown > 0 ? (
                    <span>{cooldown}</span>
                  ) : (
                    <span>{t.connectBtn}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
          </>
          )}
        </div>
      </div>
    </div>
  )
}
