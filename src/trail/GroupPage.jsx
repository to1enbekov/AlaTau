import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Link,useSearchParams} from 'react-router-dom'
import {QRCodeSVG} from 'qrcode.react'
import {ArrowUp,Check,UsersRound,MapPin,FileText,Link2} from 'lucide-react'
import {useTrail,set,uid,attempt,locate,now,notify,remote,unwrap} from './state'
import {changeGroup,createHike,current,gear,updateGroup,warnings,activeGroup} from './groups'
import {submit} from './dispatch'
import {tracks,byId} from './tracks'
import Sheet from './Sheet'
function localTime(hours){
 const d=new Date(Date.now()+hours*3600000)
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function Setup({token,done}){
 const {t}=useTranslation(),s=useTrail()
 const [busy,wait]=useState(false)
 async function save(e){
 e.preventDefault()
 const d=Object.fromEntries(new FormData(e.target))
 wait(true)
 try{
 if(token){
 if(!remote()||!s.userId)throw Error(t('authRequired'))
 await changeGroup(await unwrap(remote().rpc('join_hike',{code:token,display_name:d.display_name})))
 }else await createHike({...d,starts:new Date(d.starts).toISOString(),deadline:new Date(d.deadline).toISOString(),threshold:+d.threshold,buffer:+d.buffer})
 done()
 }finally{wait(false)}
 }
 return <form className="stack panel" onSubmit={e=>attempt(()=>save(e))}>
 <h2>{t(token?'join':'newHike')}</h2>
 <label className="stack">{t('name')}<input name="display_name" required maxLength={70} autoComplete="given-name"/></label>
 {!token&&<>
 <label className="stack">{t('groupName')}<input name="title" required maxLength={90} placeholder="AlaTau"/></label>
 <label className="stack">{t('track')}<select name="track" defaultValue={s.trackId}>{tracks.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
 {['starts','deadline'].map((k,i)=><label key={k} className="stack">{t(i?'returnTime':'start')}<input required type="datetime-local" name={k} defaultValue={localTime(i?10:0)}/></label>)}
 <div className="row">{['threshold','buffer'].map((k,i)=><label key={k} className="grow">{t(k)}<input name={k} required type="number" min={i?0:50} max={i?180:5000} defaultValue={i?15:300}/></label>)}</div></>}
 {(!remote()||!s.userId)&&<small>{t(!remote()?'local':'authRequired')}</small>}
 <button className="btn primary" disabled={busy}>{t(token?'join':'create')}</button>
 </form>
}
function Chat({g,leader}){
 const {t}=useTranslation(),s=useTrail(),[text,write]=useState('')
 async function post(body,rally=false){
 if(!body.trim())return
 const msg=await submit('group_messages',{id:crypto.randomUUID(),group_id:g.id,body,rally})
 write('');if(msg==='pending')notify(t(msg))
 }
 return <section className="panel stack"><h2>{t('chat')}</h2>
 {s.messages.slice(-18).map(m=><div key={m.id} className={m.rally?'alert':''}><small>{s.members.find(x=>x.user_id===m.user_id)?.name} · {new Date(m.created_at).toLocaleTimeString()}</small><p>{m.event?t(m.event):m.body}</p></div>)}
 <div className="chips">{['ok','rest','help','slow'].map(k=><button className="btn" key={k} onClick={()=>attempt(()=>post(t(k)))}>{t(k)}</button>)}</div>
 <form className="row" onSubmit={e=>{e.preventDefault();attempt(()=>post(text))}}><input className="grow" maxLength={800} aria-label={t('message')} placeholder={t('message')} value={text} onChange={e=>write(e.target.value)}/><button className="icon primary" aria-label={t('send')}><ArrowUp/></button></form>
 {leader&&<button className="btn tint" onClick={()=>attempt(async()=>{const p=await locate();await post(t('rally')+' '+p.lat.toFixed(5)+', '+p.lon.toFixed(5),true)})}><MapPin/>{t('rally')}</button>}</section>
}
function HikeSheet({g,mode,close}){
 const {t}=useTranslation(),s=useTrail()
 const url=location.origin+'/app/group?join='+s.invite
 const text=[g.title,byId(g.track).title,new Date(g.starts_at).toLocaleString()+' — '+new Date(g.deadline).toLocaleString(),...s.members.map(m=>m.name+' · '+(m.gear||[]).map(k=>t(k)).join(', ')),...s.contacts.map(c=>c.name+' '+c.phone),t('tripOnly')].join('\n')
 const value=mode==='card'?text:url
 return <Sheet title={t(mode)} close={close}>
 {mode==='card'?<><p className="whitespace-pre-wrap">{text}</p><a className="btn" href="https://www.gov.kz/org/emer-almaty/press/news/details/1321032?lang=ru" target="_blank" rel="noreferrer">ДЧС · Almaty Hike ↗</a><button className="btn" onClick={()=>window.print()}>PDF</button></>:s.invite?<><QRCodeSVG className="self-center" size={210} marginSize={3} value={url}/><a className="btn" href={'https://t.me/share/url?url='+encodeURIComponent(url)}>Telegram</a></>:<p>{t('localInvite')}</p>}
 {(mode==='card'||s.invite)&&<button className="btn primary" onClick={()=>attempt(async()=>{if(navigator.share)await navigator.share({text:value});else{await navigator.clipboard.writeText(value);close();notify(t('copied'))}})}>{t(navigator.share?'share':'copy')}</button>}</Sheet>
}
export default function GroupPage(){
 const {t}=useTranslation(),s=useTrail(),[params,query]=useSearchParams(),[sheet,show]=useState('')
 const g=current(s),token=params.get('join'),leader=g?.leader===uid(),mine=s.members.find(m=>m.user_id===uid()),items=mine?.gear||[]
 const issues=warnings(s)
 async function toggle(){
 set({sharing:!s.sharing})
 if(s.sharing){
 set({positions:s.positions.filter(p=>p.user_id!==uid())})
 if(remote())await unwrap(remote().from('live_locations').delete().eq('group_id',g.id).eq('user_id',uid()))
 }
 }
 if(!g&&s.demo)return <main className="page stack"><h1>{t('completed')}</h1><p>{t('demoOnly')}</p></main>
 if(!g||token||sheet==='new')return <main className="page stack"><h1>{t('group')}</h1><Setup token={token} done={()=>{query({});show('')}}/>{(g||token)&&<button className="btn" onClick={()=>{query({});show('')}}>{t('cancel')}</button>}</main>
 return <main className="page stack">
 <div className="row spread"><h1>{g.title}</h1><Link className="icon" to="/app" aria-label={t('map')}><MapPin/></Link></div>
 {s.groups.filter(h=>!h.returned_at).length>1&&<select aria-label={t('group')} value={g.id} onChange={e=>attempt(()=>changeGroup(e.target.value))}>{s.groups.filter(h=>!h.returned_at).map(h=><option key={h.id} value={h.id}>{h.title}</option>)}</select>}
 <div className="panel stack"><h2>{byId(g.track).title}</h2><small>{t('start')} · {new Date(g.starts_at).toLocaleString()}</small><b>{t('returnTime')} · {new Date(g.deadline).toLocaleString()} (+{g.buffer_minutes} min)</b>
 {new Date(g.deadline)<new Date()&&<p className="danger">{t('late')}</p>}
 {!remote()&&<small>{t(s.demo?'demoOnly':'local')}</small>}
 <div className="row">{leader&&<button className="btn tint grow" onClick={()=>show('invite')}><Link2/>{t('invite')}</button>}<button className="btn grow" onClick={()=>show('card')}><FileText/>{t('card')}</button></div>
 </div>
 <section className="panel stack"><h2 className="row"><UsersRound/>{t('members')} · {s.members.length}</h2>
 {s.members.map(m=>{const p=s.positions.find(p=>p.user_id===m.user_id),issue=issues.find(i=>i.user_id===m.user_id)
 return <div key={m.user_id}><b>{m.name}</b> {m.user_id===g.leader&&<small>{t('lead')}</small>}<p className="muted">{p?[new Date(p.updated_at).toLocaleTimeString(),p.battery!=null?p.battery+'%':'',p.heading!=null?Math.round(p.heading)+'°':''].filter(Boolean).join(' · '):t('noGPS')}</p>{issue&&<strong className="danger">{t(issue.why)} · {issue.meters} m</strong>}</div>})}
 {!s.demo&&<><label className="row spread toggle">{t('shareGPS')}<input type="checkbox" checked={!!s.sharing} disabled={!activeGroup(g)} onChange={()=>attempt(toggle)}/></label><small>{t('activeGPS')}</small></>}
 {leader&&<label>{t('threshold')} <input type="number" min="50" max="5000" defaultValue={g.threshold} onBlur={e=>{if(e.target.validity.valid)attempt(()=>updateGroup('groups',{threshold:+e.target.value}))}}/></label>}
 </section>
 <section className="panel stack"><h2>{t('checks')}</h2>
 {s.points.map(p=>{const list=s.checks.filter(c=>c.checkpoint_id===p.id)
 return <div key={p.id}><button className="btn w-full spread" disabled={!activeGroup(g)||list.some(c=>c.user_id===uid())} onClick={()=>attempt(()=>submit('checkins',{group_id:g.id,id:crypto.randomUUID(),checkpoint_id:p.id}))}><Check/>{p.title} · {list.length}/{s.members.length}</button><small>{list.map(c=>s.members.find(m=>m.user_id===c.user_id)?.name).join(', ')}</small></div>})}</section>
 <section className="panel stack"><h2>{t('gear')} · {items.length}/{gear.length}</h2>{gear.map(k=><label key={k} className="row toggle"><input type="checkbox" checked={items.includes(k)} onChange={()=>attempt(()=>updateGroup('group_members',{gear:items.includes(k)?items.filter(x=>x!==k):[...items,k]}))}/>{t(k)}</label>)}</section>
 <Chat g={g} leader={leader}/>
 {leader&&<button className="btn primary" onClick={()=>{if(confirm(t('finish')+'?'))attempt(()=>updateGroup('groups',{returned_at:now()}))}}>{t('finish')}</button>}
 {remote()&&<button className="btn" onClick={()=>show('new')}>{t('newHike')}</button>}
 {sheet&&<HikeSheet g={g} mode={sheet} close={()=>show('')}/>}
 </main>
}
