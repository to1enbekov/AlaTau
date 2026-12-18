import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTrail } from './state'
import { onTrack } from './tracks'
import { day, wallTime, parseWall } from './format'
import { sunWindow } from './timing'
import { risk } from './risk'
import { fields, summarize } from './weather'
import { get, set } from './weatherCache'
const dayMs = 86400000
async function load(track, start) {
  const key = 'week/' + track.id + '/' + wallTime(start).slice(0, 10)
  const cached = await get(key).catch(() => null)
  if (cached?.saved > Date.now() - 1800000) return cached.rows
  const points = [0, 0.5, 1].map((p) => onTrack(track, p))
  const params = new URLSearchParams({
    latitude: points.map((p) => p.lat).join(','),
    longitude: points.map((p) => p.lon).join(','),
    elevation: points.map((p) => p.altitude).join(','),
    hourly: fields,
    daily: 'sunrise,sunset',
    timeformat: 'unixtime',
    timezone: 'Asia/Almaty',
    start_date: wallTime(start).slice(0, 10),
    end_date: wallTime(start + 6 * dayMs).slice(0, 10),
  })
  const res = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw Error('forecast')
  const rows = await res.json()
  if (rows.length !== 3) throw Error('samples')
  await set(key, { saved: Date.now(), rows }).catch(() => {})
  return rows
}
export default function Week({ track, members }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [data, show] = useState(),
    [time, tick] = useState(() => Date.now())
  const first = parseWall(wallTime(time).slice(0, 10) + 'T08:00')
  const start = first + (first < time ? dayMs : 0)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    let live = true
    if (!s.demo)
      load(track, start)
        .then((rows) => {
          if (live) show({ id: track.id, start, rows })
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
    if (s.demo)
      forecasts = [0, 0.5, 1].map((p, j) => ({
        ...sun,
        alt: onTrack(track, p).altitude,
        wind: 6 + i,
        gust: [39, 24, 14, 20, 47, 35, 30][i],
        temp: 12 - j * 4,
        rain: [2, 1, 0, 0, 8, 3, 0][i],
        snow: 0,
        zero: 2900,
        code: i === 4 ? 95 : 3,
      }))
    else if (data?.id === track.id && data.start === start) {
      try {
        forecasts = data.rows.map((r, j) => summarize(r, onTrack(track, j / 2).altitude, from, to, i))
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
      from,
      suitable:
        forecasts.length === 3 && result.level !== 'riskRed' && from >= sun.sunrise && to <= sun.sunset,
    }
  })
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
