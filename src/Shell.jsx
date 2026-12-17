import {lazy,Suspense,useState} from 'react'
import {Routes,Route,Navigate,Link,useLocation} from 'react-router-dom'
import {useTranslation} from 'react-i18next'
import {LazyMotion,domAnimation,m as Motion,useReducedMotion} from 'motion/react'
import {AuthProvider} from './context/AuthContext.jsx'
import {FavoritesProvider} from './context/FavoritesContext.jsx'
import TabBar from './components/layout/TabBar'
import Controls from './Controls'
import {supabase} from './lib/supabase'
import Sync from './trail/Sync'
import Tracker from './trail/Tracker'
const GroupPage=lazy(()=>import('./trail/GroupPage'))
const MapPage=lazy(()=>import('./trail/MapPage'))
const paths={'/catalog':'Routes','/marketplace':'Marketplace','/trips':'Trips','/challenges':'Challenges','/profile':'Profile','/trip-builder/:routeId':'TripBuilder','/payment/:tripId':'Payment','/trip/:tripId':'TripDetails','/booking-history':'BookingHistory','/booking/:bookingId':'BookingDetail','/notifications':'Notifications','/seller':'SellerDashboard','/settings':'Settings'}
const pages=import.meta.glob('./pages/*Page.jsx')
const legacy=Object.entries(paths).map(([path,name])=>[path,lazy(pages['./pages/'+name+'Page.jsx'])])
function Profile(){
 const {t}=useTranslation(),[notice,setNotice]=useState('')
 return <section className="page stack"><div className="row spread"><h1>{t('profile')}</h1><Controls/></div>
 {supabase?<form className="panel stack" onSubmit={async e=>{e.preventDefault();const {error}=await supabase.auth.signInWithOtp({email:e.target.email.value,options:{emailRedirectTo:location.origin+'/app/profile'}});setNotice(error?.message||'Проверьте почту')}}><input name="email" type="email" required placeholder="Email"/><button className="btn primary">{t('login')}</button>{notice}</form>:<p>{t('local')}</p>}
 <Link className="btn" to="/profile">{t('profile')} · {t('settings')}</Link><Link className="btn" to="/challenges">{t('achieve')}</Link><Link className="btn" to="/admin">{t('moderator')}</Link><Link className="btn" to="/">AlaTau</Link></section>
}
function Content(){
 const {pathname}=useLocation(), {t}=useTranslation(),reduced=useReducedMotion()
 return <div className="shell"><Sync/><Tracker/><LazyMotion features={domAnimation}><Motion.div key={pathname} className="viewport" initial={reduced?false:{opacity:0.6,y:5}} animate={{opacity:1,y:0}} transition={{type:'spring',stiffness:400,damping:32}}>
 <Suspense fallback={<div className="skeleton">AlaTau</div>}>
 <Routes>
 <Route path="/app" element={<MapPage/>}/>
 <Route path="/app/routes" element={<main className="page stack"><h1>{t('routes')}</h1><Link className="btn" to="/catalog">{t('routes')}</Link><Link className="btn" to="/marketplace">{t('services')}</Link><Link className="btn" to="/trips">{t('events')}</Link></main>}/>
 <Route path="/app/profile" element={<Profile/>}/>
 <Route path="/app/group" element={<GroupPage/>}/>
 <Route path="/app/sos" element={<main className="page stack"><h1>SOS</h1><a className="btn emergency" href="tel:112">{t('call')}</a></main>}/>
 <Route path="/admin" element={<main className="page"><h1>{t('moderator')}</h1>{t('authRequired')}</main>}/>
 {legacy.map(([path,Page])=><Route key={path} path={path} element={<div className="legacy"><Page/></div>}/>)}
 <Route path="*" element={<Navigate to="/app" replace/>}/>
 </Routes></Suspense></Motion.div></LazyMotion><TabBar/></div>
}
export default function Shell(){return <AuthProvider><FavoritesProvider><Content/></FavoritesProvider></AuthProvider>}
