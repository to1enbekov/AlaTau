import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { LazyMotion, domAnimation, m as Motion, useReducedMotion } from 'motion/react'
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
  '/profile': 'Profile',
  '/trip-builder/:routeId': 'TripBuilder',
  '/payment/:tripId': 'Payment',
  '/trip/:tripId': 'TripDetails',
  '/booking-history': 'BookingHistory',
  '/booking/:bookingId': 'BookingDetail',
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
  const { pathname } = useLocation(),
    reduced = useReducedMotion()
  return (
    <div className="shell">
      <Sync />
      <Demo />
      <Tracker />
      <LazyMotion features={domAnimation}>
        <Motion.div
          key={pathname}
          className="viewport"
          initial={reduced ? false : { opacity: 0.6, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        >
          <Suspense fallback={<div className="skeleton">AlaTau</div>}>
            <Routes>
              <Route path="/app" element={<MapPage />} />
              <Route path="/app/routes" element={<TrailRoutes />} />
              <Route path="/app/profile" element={<Profile />} />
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
              <Route path="*" element={<Navigate to="/app" replace />} />
            </Routes>
          </Suspense>
        </Motion.div>
      </LazyMotion>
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
