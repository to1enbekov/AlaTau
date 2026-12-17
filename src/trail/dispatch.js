import {get,set,remote,uid,unwrap,now} from './state'
import {refresh} from './refresh'
import {assessment,reputation,ttl} from './hazards'
import i18n from '../i18n'
export function localAction(type,data,photo){
 const s=get(),row={...data,user_id:uid(),created_at:data.created_at||now()}
 if(type==='sos_events')set({sos:[row,...s.sos]})
 if(type==='cancel')set({sos:s.sos.filter(x=>x.id!==data.id)})
 if(type==='group_messages')set({messages:[...s.messages,row]})
 if(type==='checkins')set({checks:[...s.checks,row]})
 if(type==='report'){
 const status=/https?:|казино|casino/i.test(row.description)?'review':'new'
 const report={...row,status,photo:photo?URL.createObjectURL(photo):null,trust:50,expires_at:new Date(Date.parse(row.created_at)+ttl[row.kind]*3600000).toISOString()}
 set({reports:[report,...s.reports]})
 }
 if(type==='vote'){
 const r=s.reports.find(r=>r.id===data.rid)
 if(r.user_id===uid()||r.voted)throw Error('Голос уже учтён')
 const votes=[...(r.votes||[]),{present:data.yes,trust:50}]
 const status=assessment(votes,r.status)
 set({reports:s.reports.map(p=>p.id===r.id?{...r,status,votes,voted:true,trust:reputation(r.trust,r.status,status)}:p)})
 }
}
export async function deliver(type,data,photo){
 const db=remote()
 if(type==='report'){
 const payload={...data}
 if(photo){
 payload.photo=uid()+'/'+data.id+'.jpg'
 const {error}=await db.storage.from('hazards').upload(payload.photo,photo,{contentType:'image/jpeg'})
 if(error&&String(error.statusCode)!=='409')throw error
 }
 const rid=await unwrap(db.rpc('report',{payload}))
 if(rid===data.id&&photo&&localStorage.getItem('photoAI')==='yes')db.functions.invoke('guide',{body:{mode:'moderate',report:rid,locale:i18n.language}}).catch(()=>{})
 else if(rid===data.id&&!photo&&payload.description)db.functions.invoke('guide',{body:{mode:'moderate',report:rid,locale:i18n.language}}).catch(()=>{})
 return rid
 }
 if(type==='vote')return unwrap(db.rpc('vote',data))
 if(type==='cancel')return unwrap(db.from('sos_events').update({cancelled_at:data.cancelled_at}).eq('id',data.id))
 if(['checkins','group_messages','sos_events'].includes(type))return unwrap(db.from(type).insert(data))
 throw Error(type)
}
export async function submit(type,data,photo){
 if(!remote()){localAction(type,data,photo);return get().demo?'demoOnly':'local'}
 if(!get().userId)throw Error(i18n.t('authRequired'))
 await deliver(type,data,photo);await refresh()
 return 'posted'
}
