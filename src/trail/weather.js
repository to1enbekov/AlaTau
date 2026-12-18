import { useState, useEffect } from 'react'
import { get as read, set as save } from './weatherCache'
import { onTrack } from './tracks'
const fields =
  'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,snowfall,freezing_level_height,weather_code'
const dateKey = (time) => new Date(time + 18000000).toISOString().slice(0, 10)
export function summarize(row, alt, start, end) {
  const h = row.hourly
  const indices = h.time
    .map((n, i) => (n * 1000 >= start - 3599999 && n * 1000 <= end ? i : -1))
    .filter((i) => i !== -1)
  if (!indices.length || fields.split(',').some((k) => indices.some((i) => !Number.isFinite(h[k]?.[i]))))
    throw Error('incomplete')
  const extreme = (k, fn = Math.max) => fn(...indices.map((i) => h[k][i]))
  return {
    alt,
    wind: extreme('wind_speed_10m'),
    gust: extreme('wind_gusts_10m'),
    temp: extreme('temperature_2m', Math.min),
    rain: extreme('precipitation'),
    snow: extreme('snowfall'),
    zero: extreme('freezing_level_height', Math.min),
    code: extreme('weather_code'),
    sunrise: row.daily.sunrise[0] * 1000,
    sunset: row.daily.sunset[0] * 1000,
  }
}
export async function forecast(track, start, end) {
  const pts = [0, 0.5, 1].map((n) => onTrack(track, n))
  const key = track.id + dateKey(start) + dateKey(end)
  let cached = await read(key)
  if (!cached || cached.saved < Date.now() - 1800000) {
    const params = new URLSearchParams({
      latitude: pts.map((p) => p.lat).join(','),
      longitude: pts.map((p) => p.lon).join(','),
      elevation: pts.map((p) => p.altitude).join(','),
      timezone: 'Asia/Almaty',
      timeformat: 'unixtime',
      hourly: fields,
      daily: 'sunrise,sunset',
      start_date: dateKey(start),
      end_date: dateKey(end),
    })
    const res = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
      signal: AbortSignal.timeout(8500),
    })
    if (!res.ok) throw Error('forecast')
    cached = { rows: await res.json(), saved: Date.now() }
    await save(key, cached)
  }
  return cached.rows.map((v, i) => summarize(v, pts[i].altitude, start, end))
}
export function useWeather(track, start, end, demo) {
  const [data, setData] = useState(null)
  const stamp = [track.id, start, end, demo].join('/')
  useEffect(() => {
    if (demo) return
    let active = true
    function update() {
      forecast(track, start, end)
        .then((rows) => {
          if (active) setData({ stamp, rows })
        })
        .catch(() => {
          if (active) setData({ stamp, rows: [] })
        })
    }
    update()
    const timer = setInterval(update, 1800000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [track, start, end, demo, stamp])
  if (demo)
    return [0, 0.5, 1].map((p, i) => ({
      alt: onTrack(track, p).altitude,
      wind: 12 + i * 4,
      gust: 20 + i * 7,
      temp: 13 - i * 5,
      rain: 0.2,
      snow: 0,
      zero: 3200,
      code: 3,
      sunrise: start - 3600000,
      sunset: start + 12 * 3600000,
    }))
  return data?.stamp === stamp ? data.rows : []
}
