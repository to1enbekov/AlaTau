import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
const Landing = lazy(() => import('./pages/LandingPage'))
const Shell = lazy(() => import('./Shell'))
export default function App() {
  const { pathname } = useLocation()
  return (
    <Suspense
      fallback={
        <div className="skeleton" role="status">
          AlaTau
        </div>
      }
    >
      {pathname === '/' ? <Landing /> : <Shell />}
    </Suspense>
  )
}
