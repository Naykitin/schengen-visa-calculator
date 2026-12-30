import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initialLanguage, loadLanguage } from './lib/i18n'

// A page opened before an update asks for files that no longer exist. One reload brings the new ones
const RELOADED_KEY = 'naymad_reloaded_at'
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(RELOADED_KEY)) < 60000) return
  sessionStorage.setItem(RELOADED_KEY, String(Date.now()))
  window.location.reload()
})

const start = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
// Without the chosen language the app still works, in English
loadLanguage(initialLanguage()).then(start, start)
