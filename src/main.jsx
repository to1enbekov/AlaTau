import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource-variable/inter/wght.css'
import './index.css'
import './safety.css'
import './ui/ui.css'
import './i18n'
import App from './App'
import { initTheme } from './theme'
import { captureInstall } from './install'
captureInstall()
if (!window.Capacitor?.isNativePlatform?.()) registerSW({ immediate: true })
if (window.Capacitor?.isNativePlatform?.()) import('./lib/android-auth').then((m) => m.listen())
function start() {
  if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1) || '/app')
  if (
    location.pathname === '/' &&
    (window.Capacitor?.isNativePlatform?.() || location.hash.includes('access_token='))
  )
    history.replaceState(null, '', '/app' + location.search + location.hash)
  if (location.pathname === '/' && /[?#&](error|error_code)=/.test(location.search + location.hash))
    history.replaceState(null, '', '/app/profile' + location.search + location.hash)
  initTheme()
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
}
start()
