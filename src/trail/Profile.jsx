import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Link,useSearchParams} from 'react-router-dom'
import {purge,remove,pending} from './outbox'
import Controls from '../Controls'
import {useTrail,remote,attempt,unwrap,notify,uid,demoMode} from './state'
import {useAuth} from '../context/AuthContext'
import {refresh} from './refresh'
import {byId} from './tracks'
function Telegram({link}){
 const host=useRef()
 useEffect(()=>{
 window.onTelegramAuth=widget=>attempt(async()=>{
 const {data,error}=await remote().functions.invoke('telegram-auth',{body:{widget,link}})
 if(error)throw error
 if(data.session)await remote().auth.setSession(data.session)
 if(data.linked)notify('Telegram ✓')
 })
 const script=document.createElement('script')
 script.src='https://telegram.org/js/telegram-widget.js?22';script.async=true
 Object.assign(script.dataset,{telegramLogin:'aalatau_bot',size:'large',onauth:'onTelegramAuth(user)',requestAccess:'write'})
 const target=host.current;target.append(script)
 return()=>{target.replaceChildren();delete window.onTelegramAuth}
 },[link])
 return <div ref={host}/>
}
async function push(){
 const db=remote(),{data}=await db.functions.invoke('telegram-auth',{body:{vapid:true}})
 if(!data?.key||!('PushManager' in window))throw Error('Web Push / VAPID недоступен')
 const sw=await navigator.serviceWorker.ready
 const sub=await sw.pushManager.getSubscription()||await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:data.key})
 await unwrap(db.from('push_subscriptions').upsert({user_id:uid(),subscription:sub.toJSON(),endpoint:sub.endpoint},{onConflict:'endpoint'}))
 notify('Web Push ✓')
}
async function logout(){
 const db=remote()
 const reg=await navigator.serviceWorker?.getRegistration()
 const sub=await reg?.pushManager?.getSubscription()
 if(sub){await unwrap(db.from('push_subscriptions').delete().eq('endpoint',sub.endpoint));await sub.unsubscribe()}
 await purge(uid())
 await db.auth.signOut();location.replace('/')
}
function Personal(){
 const {t}=useTranslation(),s=useTrail(),db=remote(),[params,query]=useSearchParams(),[invite,share]=useState('')
 const code=params.get('contact')||sessionStorage.getItem('contact')
 async function save(e,table){
 e.preventDefault()
 const data=Object.fromEntries(new FormData(e.target))
 if(table==='emergency_contacts')await unwrap(db.from(table).insert(data))
 else await unwrap(db.from(table).upsert({...data,user_id:uid()}))
 e.target.reset();await refresh();notify(t('posted'))
 }
 return <>
 {code&&<button className="btn primary" onClick={()=>attempt(async()=>{const ok=await unwrap(db.rpc('accept_contact',{code}));if(!ok)throw Error('Ссылка недействительна');sessionStorage.removeItem('contact');query({});notify('✓')})}>{t('consent')}</button>}
 <section className="panel stack"><h2>{t('trust')} · {s.profile.score??50}/100</h2>
 <label>{t('experience')} <select value={s.profile.experience??1} onChange={e=>attempt(async()=>{await unwrap(db.from('hiking_preferences').upsert({user_id:uid(),experience:+e.target.value}));await refresh()})}>{['low','medium','high'].map((k,i)=><option key={k} value={i}>{t(k)}</option>)}</select></label>
 <button className="btn" onClick={()=>attempt(push)}>{t('push')}</button>
 <label className="row spread">Telegram<input type="checkbox" checked={!!s.profile.telegram} onChange={e=>attempt(async()=>{await unwrap(db.from('hiking_preferences').upsert({user_id:uid(),telegram:e.target.checked}));await refresh()})}/></label>
 </section>
 <form className="panel stack" onSubmit={e=>attempt(()=>save(e,'medical_info'))} key={JSON.stringify(s.medical)}><h2>{t('med')}</h2><small>{t('privacy')}</small>
 {['blood','allergies'].map(k=><input name={k} key={k} maxLength="300" placeholder={t(k)} aria-label={t(k)} defaultValue={s.medical[k]||''}/>)}<button className="btn">{t('save')}</button></form>
 <section className="panel stack"><h2>{t('contacts')}</h2>
 {s.contacts.map(c=><div className="stack" key={c.id}><p>{c.name} · {c.phone} {c.contact_id?'✓':''}</p>
 {!c.contact_id&&<button className="btn tint" onClick={()=>attempt(async()=>{
 const old=await unwrap(db.from('contact_invites').select('*').eq('contact',c.id).maybeSingle())
 if(old)await unwrap(db.from('contact_invites').delete().eq('id',old.id))
 const {id}=await unwrap(db.from('contact_invites').insert({contact:c.id}).select().single())
 const url=location.origin+'/app/profile?contact='+id
 share(url);if(navigator.share)await navigator.share({url})
 })}>{t('linkContact')}</button>}
 <button className="btn" onClick={()=>attempt(async()=>{await unwrap(db.from('emergency_contacts').delete().eq('id',c.id));await refresh()})}>{t('remove')}</button></div>)}
 {invite&&<input readOnly value={invite} onClick={e=>e.target.select()}/>}
 <form className="stack" onSubmit={e=>attempt(()=>save(e,'emergency_contacts'))}><input name="name" placeholder={t('name')} required maxLength="80"/><input name="phone" placeholder={t('phone')} type="tel" pattern="[+]?[0-9]{7,15}" required/><button className="btn">{t('save')}</button></form></section>
 <button className="btn" onClick={()=>attempt(logout)}>{t('logout')}</button></>
}
export default function Profile(){
 const {t}=useTranslation(),{user}=useAuth(),s=useTrail(),db=remote(),[params]=useSearchParams()
 const [notice,change]=useState('')
 async function sign(e){
 e.preventDefault()
 if(params.get('contact'))sessionStorage.setItem('contact',params.get('contact'))
 if(params.get('join'))sessionStorage.setItem('join',params.get('join'))
 await unwrap(db.auth.signInWithOtp({email:e.target.email.value,options:{emailRedirectTo:location.origin+'/app/profile'+location.search}}));change('Проверьте почту')
 }
 return <main className="page stack">
 <div className="row spread"><h1>{t('profile')}</h1><Controls/></div>
 <button className="btn primary" onClick={()=>demoMode(!s.demo)}>{t(s.demo?'exitDemo':'demo')}</button>
 {!db?<small>{t(s.demo?'demoOnly':'local')}</small>:<>
 {!user?<form className="panel stack" onSubmit={e=>attempt(()=>sign(e))}><input type="email" name="email" required placeholder="Email"/><button className="btn tint">{t('login')}</button>{notice}</form>:<Personal/>}
 <details className="panel"><summary>{t('link')}</summary><Telegram link={!!user}/></details></>}
 <section className="panel stack"><h2>{t('settings')}</h2>
 <label className="row spread">{t('theme')}<select defaultValue={localStorage.getItem('theme')||'auto'} onChange={e=>{localStorage.setItem('theme',e.target.value);window.dispatchEvent(new Event('theme'))}}>{['auto','light','dark'].map(k=><option value={k} key={k}>{t(k)}</option>)}</select></label>
 <label className="row spread">GPS<select defaultValue={localStorage.getItem('gpsInterval')||15} onChange={e=>localStorage.setItem('gpsInterval',e.target.value)}>{[15,30,60,120].map(n=><option key={n} value={n}>{n} s</option>)}</select></label>
 <small>{t('sync')} · {s.updated?new Date(s.updated).toLocaleString():'—'}</small></section>
 {s.queue.map(q=><button key={q.key} className="btn" onClick={()=>attempt(async()=>{if(confirm(t('remove')+'?')){await remove(q.key);if(!(await pending(uid())).length)location.reload()}})}>{t('pending')} · {q.type} · {q.failed||q.attempts} · {t('remove')}</button>)}
 <details className="panel"><summary>{t('history')}</summary>{s.groups.map(g=><p key={g.id}>{g.title} · {byId(g.track).title} · {new Date(g.starts_at).toLocaleDateString()}</p>)}</details>
 <Link className="btn" to="/profile">{t('profile')} · {t('settings')}</Link><Link className="btn" to="/challenges">{t('achieve')}</Link>
 {(s.role||s.demo)&&<Link className="btn" to="/admin">{t('moderator')}</Link>}<Link className="btn" to="/">AlaTau</Link></main>
}
