import { useState, useEffect } from 'react'
import { current } from './groups'
import { useTrail } from './state'
import { byId } from './tracks'
import { useWeather } from './weather'
import { active } from './hazards'
import { trailDistance } from './geo'
import { risk } from './risk'
export function usePlan() {
  const s = useTrail(),
    track = byId(s.trackId),
    g = current(s),
    same = g?.track === track.id
  const [time, tick] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const start =
    same && s.demo ? Date.parse(g.starts_at) : same ? Math.max(time, Date.parse(g.starts_at)) : time
  const end = same ? Math.max(start + 3600000, Date.parse(g.deadline)) : start + track.hours * 3600000
  const forecasts = useWeather(track, start, end, s.demo)
  const members = same ? s.members : []
  const result = risk({
    track,
    forecasts: forecasts.stale ? [] : forecasts,
    reports: s.reports.filter((p) => !p.example),
    members,
    start,
    end,
    hasFeed: !!(s.demo || (s.network && s.updated && time - Date.parse(s.updated) < 900000)),
  })
  const along = s.reports.filter((r) => active(r, s.demoTime ?? time) && trailDistance(r, track.line) < 300)
  return { track, forecasts, result, members, start, end, along }
}
