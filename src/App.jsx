import { useTranslation } from 'react-i18next'
import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
const Landing = lazy(() => import('./pages/LandingPage'))
const Watch = lazy(() => import('./pages/WatchPage'))
const Shell = lazy(() => import('./Shell'))
export default function App() {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  useEffect(() => {
    const pages = {
      '/': 'title',
      '/app': 'map',
      '/app/group': 'group',
      '/app/profile': 'profile',
      '/app/profile/native': 'profile',
      '/app/routes': 'routes',
      '/app/sos': 'sos',
      '/admin': 'moderator',
      '/trips': 'findPeople',
      '/catalog': 'catalog',
      '/challenges': 'achieve',
      '/marketplace': 'services',
      '/settings': 'editProfile',
      '/booking-history': 'bookings',
      '/notifications': 'notifications',
      '/seller': 'services',
      '/watch': 'watchTitle',
    }
    document.title = 'AlaTau · ' + t(pages[pathname] || 'routes')
  }, [pathname, t])
  return (
    <Suspense
      fallback={
        <div className="skeleton" role="status">
          AlaTau
        </div>
      }
    >
      {pathname === '/' ? <Landing /> : pathname === '/watch' ? <Watch /> : <Shell />}
    </Suspense>
  )
}
