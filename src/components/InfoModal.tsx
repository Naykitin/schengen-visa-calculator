import React, { useEffect } from 'react'
import { BookOpen, ExternalLink, Scale, ShieldCheck, X } from 'lucide-react'
import type { TranslationDictionary } from '../lib/i18n'

interface InfoModalProps {
  isOpen: boolean
  t: TranslationDictionary
  onClose: () => void
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, t, onClose }) => {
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

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl relative max-h-[85dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-slide-up sm:animate-fade-in z-10">
        <div className="w-10 h-1.5 bg-slate-700/80 rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">{t.infoModalTitle}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label={t.mapClose}
            className="w-11 h-11 -mr-2 flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors shrink-0 ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 overscroll-contain space-y-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] text-xs text-slate-300 leading-relaxed">
          <section className="space-y-1.5">
            <h4 className="font-bold text-slate-100 text-sm">{t.infoMainPrincipleTitle}</h4>
            <p>{t.infoMainPrincipleText}</p>
          </section>

          <section className="space-y-1.5 p-3.5 bg-slate-950/70 border border-slate-800 rounded-2xl">
            <h4 className="font-bold text-amber-300 text-xs">{t.infoSlidingWindowTitle}</h4>
            <p>{t.infoSlidingWindowText}</p>
          </section>

          <section className="space-y-2">
            <h4 className="font-bold text-slate-100 text-sm">{t.infoKeyRulesTitle}</h4>
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              <li>{t.infoRule1}</li>
              <li>{t.infoRule2}</li>
              <li>{t.infoRule3}</li>
            </ul>
          </section>

          {/* Legal Disclaimer Section */}
          <section className="p-3.5 bg-slate-950/80 border border-slate-800/90 rounded-2xl space-y-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <Scale className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t.disclaimerTitle}</span>
            </div>
            <p className="leading-relaxed text-slate-400">
              {t.disclaimerFull}
            </p>
            <div className="pt-1">
              <a
                href="https://ec.europa.eu/assets/home-affairs/schengen-calculator/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 font-medium"
              >
                <span>{t.officialEuCalculatorLink}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </section>

          <section className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t.infoOpenSourceBadge}</span>
            </div>
            <a
              href="https://github.com/Naykitin/schengen-visa-calculator"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              GitHub <ExternalLink className="w-3 h-3" />
            </a>
          </section>
          <p className="text-[11px] text-slate-500">
            Map data: Natural Earth,{' '}
            <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" className="underline">
              GeoNames
            </a>{' '}
            (CC BY 4.0)
          </p>
        </div>
      </div>
    </div>
  )
}
