import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka/index.css'
import '@fontsource-variable/nunito/index.css'
import './index.css'
import App from './App.jsx'
import { watchErrors } from './report'
import { applyMotion } from './game/useMotion'

watchErrors()
applyMotion()

// iOS Safari only applies :active (our press feedback) when a touch
// listener exists; passive, so scrolling is unaffected.
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// installable app shell (production only, so dev HMR is never cached)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
