import {get,set,remote,unwrap,now} from './state'
let generation=0
export async function refresh(){
 const db=remote(),s=get()
 if(!db||!navigator.onLine)return
 const id=++generation
 const values={}
 const query=async(key,table,apply=q=>q)=>{
 const result=await unwrap(apply(db.from(table).select('*')))
 values[key]=result
 }
 await Promise.all([query('reports','hazard_reports',q=>q.order('created_at',{ascending:false}).limit(300)),query('alerts','official_alerts',q=>q.gt('expires_at',now()))])
 if(s.userId){
 const mods=await unwrap(db.from('moderators').select('user_id'));values.role=!!mods.length
 }
 if(id===generation&&!get().demo)set({...values,updated:now()})
}
export function invalidate(){generation++}
