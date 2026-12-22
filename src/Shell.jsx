import { tracks } from './trail/tracks'
import { selectTrack } from './trail/state'
import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { animate } from 'motion/mini'
import { spring } from 'motion'
import { useLayoutEffect, useRef } from 'react'
import { AuthProvider } from './context/AuthContext.jsx'
import { FavoritesProvider } from './context/FavoritesContext.jsx'
import TabBar from './components/layout/TabBar'
import Sync from './trail/Sync'
import Demo from './trail/Demo'
import Tracker from './trail/Tracker'
const GroupPage = lazy(() => import('./trail/GroupPage'))
const MapPage = lazy(() => import('./trail/MapPage'))
const paths = {
  '/catalog': 'Routes',
  '/marketplace': 'Marketplace',
  '/trips': 'Trips',
  '/challenges': 'Challenges',
  '/trip-builder/:routeId': 'TripBuilder',
  '/payment/:tripId': 'Payment',
  '/trip/:tripId': 'TripDetails',
  '/booking-history': 'BookingHistory',
  '/notifications': 'Notifications',
  '/seller': 'SellerDashboard',
  '/settings': 'Settings',
}
const pages = import.meta.glob('./pages/*Page.jsx')
const legacy = Object.entries(paths).map(([path, name]) => [
  path,
  lazy(pages['./pages/' + name + 'Page.jsx']),
])
const TrailRoutes = lazy(() => import('./trail/Routes'))
const Admin = lazy(() => import('./trail/Admin'))
const Profile = lazy(() => import('./trail/Profile'))
const SosPage = lazy(() => import('./trail/SosPage'))
function Content() {
  const { pathname, search } = useLocation(),
    viewport = useRef(null)
  useLayoutEffect(() => {
    const id = new URLSearchParams(search).get('track')
    if (tracks.some((t) => t.id === id)) selectTrack(id)
  }, [search])
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = animate(
      viewport.current,
      {
        transform: ['translateY(5px)', 'translateY(0px)'],
        opacity: [0.6, 1],
      },
      { type: spring, stiffness: 400, damping: 32 },
    )
    return () => animation.cancel()
  }, [pathname])
  return (
    <div className="shell">
      <Sync />
      <Demo />
      <Tracker />
      <div ref={viewport} key={pathname} className="viewport">
        <Suspense fallback={<div className="skeleton">AlaTau</div>}>
          <Routes>
            <Route path="/app" element={<MapPage />} />
            <Route path="/app/routes" element={<TrailRoutes />} />
            <Route path="/app/profile" element={<Profile />} />
            <Route path="/app/profile/native" element={<Profile />} />
            <Route path="/app/group" element={<GroupPage />} />
            <Route path="/app/sos" element={<SosPage />} />
            <Route path="/admin" element={<Admin />} />
            {legacy.map(([path, Page]) => (
              <Route
                key={path}
                path={path}
                element={
                  <div className="legacy">
                    <Page />
                  </div>
                }
              />
            ))}
            <Route path="/profile" element={<Navigate to="/app/profile" replace />} />
            <Route path="/booking/:id" element={<Navigate to="/booking-history" replace />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </Suspense>
      </div>
      <TabBar />
    </div>
  )
}
export default function Shell() {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <Content />
      </FavoritesProvider>
    </AuthProvider>
  )
}
