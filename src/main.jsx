import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import './safety.css'
import './i18n'
import App from './App'
import { initTheme } from './theme'
import { captureInstall } from './install'
captureInstall()
if (!window.Capacitor?.isNativePlatform?.()) registerSW({ immediate: true })
if (window.Capacitor?.isNativePlatform?.()) import('./lib/android-auth').then((m) => m.listen())
function start() {
  const tg = window.Telegram?.WebApp
  if (tg?.initData) {
    tg.ready()
    tg.expand()
  }
  if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1) || '/app')
  if (
    location.pathname === '/' &&
    (tg?.initData || window.Capacitor?.isNativePlatform?.() || location.hash.includes('access_token='))
  )
    history.replaceState(null, '', '/app' + location.search + location.hash)
  initTheme()
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
}
if (/tgWebAppData/.test(location.hash) && !window.Telegram?.WebApp) {
  import('@twa-dev/sdk').then(start, start)
} else start()
