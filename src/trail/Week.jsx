import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTrail } from './state'
import { day, wallTime, parseWall } from './format'
import { sunWindow } from './timing'
import { risk } from './risk'
import { hourly, forInterval, demoForecast } from './weather'
const dayMs = 86400000
export default function Week({ track, members }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [data, show] = useState(),
    [time, tick] = useState(() => Date.now())
  const first = parseWall(wallTime(time).slice(0, 10) + 'T08:00')
  const start = first + (!s.demo && first < time ? dayMs : 0)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    let live = true
    if (!s.demo)
      hourly(track)
        .then((rows) => {
          if (live) show(rows.stale ? null : { id: track.id, start, raw: rows })
        })
        .catch(() => {
          if (live) show(null)
        })
    return () => {
      live = false
    }
  }, [track, s.demo, s.network, start, time])
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = start + dayMs * i,
      to = from + track.hours * 36e5
    const sun = sunWindow(track, from)
    let forecasts = []
    if (s.demo) forecasts = demoForecast(track, from, i)
    else if (data?.id === track.id && data.start === start) {
      try {
        forecasts = forInterval(data.raw, track, from, to)
      } catch {
        forecasts = []
      }
    }
    const result = risk({
      track,
      forecasts,
      members,
      reports: s.reports.filter((p) => !p.example),
      hasFeed: s.demo || !!(s.network && s.updated && time - Date.parse(s.updated) < 900000),
      start: from,
      end: to,
    })
    return {
      ...result,
      valid: forecasts.length === 3,
      from,
      suitable:
        forecasts.length === 3 && result.level !== 'riskRed' && from >= sun.sunrise && to <= sun.sunset,
    }
  })
  if (!days.every((d) => d.valid)) return null
  const best = days.filter((d) => d.suitable).sort((a, b) => a.score - b.score)[0]
  return (
    <section className="panel stack week">
      <h2>{t('week')}</h2>
      <strong>{best ? t('lowest') + ' · ' + day(best.from) : t('noBest')}</strong>
      <div className="weekGrid">
        {days.map((d) => (
          <div key={d.from} className={d.level + (d === best ? ' recommended' : '')}>
            <small>{day(d.from)}</small>
            <b>{d.score}/100</b>
          </div>
        ))}
      </div>
      <small>
        {s.demo ? t('example') : 'Open-Meteo'} · {t('dayPlan')}
      </small>
      {days.some((d) => !d.complete) && <small>{t('partial')}</small>}
    </section>
  )
}
