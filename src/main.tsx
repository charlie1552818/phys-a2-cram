import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './utils/pwaInstall'
import 'katex/dist/katex.min.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/cram.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return
      refreshing = true
      window.location.reload()
    })

    const base = import.meta.env.BASE_URL || '/'
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .then((reg) => {
        const notifyUpdate = (waitingWorker: ServiceWorker) => {
          window.dispatchEvent(
            new CustomEvent('phys-cram-sw-update', { detail: { worker: waitingWorker } }),
          )
        }

        if (reg.waiting && navigator.serviceWorker.controller) {
          notifyUpdate(reg.waiting)
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing
          if (!installing) return
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdate(installing)
            }
          })
        })

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => undefined)
          }
        })
      })
      .catch(() => {
        // Ignore registration errors on restricted preview contexts
      })
  })
}
