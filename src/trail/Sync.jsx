import {useEffect} from 'react'
import {set,useTrail,get,remote,resetSession} from './state'
import {useAuth} from '../context/AuthContext'
import {useTranslation} from 'react-i18next'
import {refresh,invalidate} from './refresh'
export default function Sync(){
 const {user}=useAuth(),s=useTrail(),{t}=useTranslation()
 useEffect(()=>{
 if(get().demo)return
 resetSession(user?.id)
 const update=()=>refresh().catch(()=>set({updated:null}))
 const db=remote()
 update()
 const timer=setInterval(update,60000)
 let channel
 if(db){channel=db.channel('safety');for(const table of ['hazard_reports','official_alerts','groups','group_members','live_locations','group_messages','group_checkpoints','checkins','sos_events'])channel.on('postgres_changes',{event:'*',schema:'public',table},update);channel.subscribe()}
 return ()=>{invalidate();clearInterval(timer);if(channel)db.removeChannel(channel)}
 },[user?.id])
 useEffect(()=>{const sync=()=>{set({network:navigator.onLine});if(navigator.onLine)refresh().catch(()=>{})};window.addEventListener('online',sync);window.addEventListener('offline',sync);return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}},[])
 return <>{s.toast&&<div role="status" className="flash">{s.toast}</div>}{(!s.network||s.queue.length>0)&&<div className="sync glass">{!s.network?t('offline'):''} {s.queue.length>0&&t('pending')+' '+s.queue.length} {s.updated&&new Date(s.updated).toLocaleTimeString()}</div>}</>
}
