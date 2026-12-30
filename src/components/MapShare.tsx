import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, Share2, X } from 'lucide-react'
import type { CountryKind, WorldData } from '../globe/data'
import { mapPicture } from '../globe/mapPicture'
import { canShareFile, shareOrDownload } from '../lib/files'
import type { TranslationDictionary } from '../lib/i18n'
import type { visitedStats } from '../lib/visited'

interface MapShareProps {
  world: WorldData
  kinds: Record<string, CountryKind>
  stats: ReturnType<typeof visitedStats>
  t: TranslationDictionary
  onClose: () => void
}

export const MapShare: React.FC<MapShareProps> = ({ world, kinds, stats, t, onClose }) => {
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)

  // Drawn before the button is pressed: the share sheet opens only right after a tap
  useEffect(() => {
    let url = ''
    let active = true
    mapPicture({
      world,
      kinds,
      title: t.shareMapTitle,
      facts: [
        { value: String(stats.total), label: t.visitedCountriesLabel },
        { value: `${stats.worldPercent}%`, label: t.visitedWorldLabel },
        { value: `${stats.schengen}/${stats.schengenTotal}`, label: t.visitedSchengenLabel },
      ],
    })
      .then((file) => {
        if (!active) return
        url = URL.createObjectURL(file)
        setPicture({ file, url })
      })
      .catch((err) => {
        console.warn('Map picture failed:', err)
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const canShare = picture && canShareFile(picture.file)
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.shareMapBtn} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-sm flex flex-col gap-3">
        <button onClick={onClose} aria-label={t.mapClose} className="self-end w-11 h-11 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800">
          <X className="w-5 h-5" />
        </button>
        {picture && <img src={picture.url} alt={t.shareMapTitle} className="max-h-[calc(100svh-11rem)] mx-auto rounded-2xl border border-slate-700" />}
        {failed && <p className="text-sm text-slate-200 text-center">{t.exportFailed}</p>}
        <button
          onClick={() => picture && shareOrDownload(picture.file)}
          disabled={!picture}
          className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-bold text-white active:scale-95 transition-all"
        >
          {canShare ? <Share2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          {canShare ? t.shareBtn : t.downloadBtn}
        </button>
      </div>
    </div>,
    document.body
  )
}
