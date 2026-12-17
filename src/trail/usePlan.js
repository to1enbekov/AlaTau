import {useState} from 'react'
import {current} from './groups'
import {useTrail} from './state'
import {byId} from './tracks'
import {useWeather} from './weather'
import {risk} from './risk'
export function usePlan(){
 const s=useTrail(),track=byId(s.trackId),g=current(s),same=g?.track===track.id
 const [time]=useState(()=>Date.now())
 const start=same?Math.max(time,Date.parse(g.starts_at)):time
 const end=same?Math.max(start+3600000,Date.parse(g.deadline)):start+track.hours*3600000
 const forecasts=useWeather(track,start,end,s.demo)
 const members=same?s.members:[]
 const result=risk({track,forecasts,reports:s.reports,members,start,end,hasFeed:!!(s.demo||s.updated&&time-Date.parse(s.updated)<900000)})
 return {track,forecasts,result,members,start,end}
}
