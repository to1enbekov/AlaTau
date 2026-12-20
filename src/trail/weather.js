import snapshot from './forecast-demo.json'
import { sunWindow } from './timing'
import { useState, useEffect } from 'react'
import { get as read, set as save } from './weatherCache'
import { onTrack } from './tracks'
export const fields =
  'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,snowfall,freezing_level_height,weather_code'
const dateKey = (time) => new Date(time + 18000000).toISOString().slice(0, 10)
export function summarize(row, alt, start, end, day = 0) {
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
    sunrise: row.daily.sunrise[day] * 1000,
    sunset: row.daily.sunset[day] * 1000,
  }
}
const pending = new Map()
const hour = 3600000
export async function hourly(track) {
  const key = 'hourly-v3:' + track.id
  if (pending.has(key)) return pending.get(key)
  const request = async () => {
    const cached = await read(key).catch(() => null)
    if (cached && Date.now() - cached.saved < hour) return cached
    try {
      const points = [0, 0.5, 1].map((n) => onTrack(track, n))
      const url = import.meta.env.MODE === 'offline' ? null : import.meta.env.VITE_SUPABASE_URL?.trim()
      const params = new URLSearchParams({
        latitude: points.map((p) => p.lat).join(','),
        longitude: points.map((p) => p.lon).join(','),
        elevation: points.map((p) => p.altitude).join(','),
        timezone: 'Asia/Almaty',
        timeformat: 'unixtime',
        hourly: fields,
        daily: 'sunrise,sunset',
        start_date: dateKey(Date.now()),
        end_date: dateKey(Date.now() + 8 * 86400000),
      })
      const endpoint = url
        ? url + '/functions/v1/weather?track=' + encodeURIComponent(track.id)
        : 'https://api.open-meteo.com/v1/forecast?' + params
      const response = await fetch(endpoint, {
        signal: AbortSignal.timeout(12500),
        headers: url ? { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY } : {},
      })
      if (!response.ok) throw Error('weather')
      const value = await response.json()
      const raw = url ? value : { rows: value, saved: Date.now() }
      if (
        raw?.rows?.length !== 3 ||
        !Number.isFinite(raw.saved) ||
        !raw.rows.every((r) => r.hourly?.time?.length && r.daily?.sunrise?.length)
      )
        throw Error('samples')
      if (cached && cached.saved > raw.saved) return { ...cached, stale: true }
      await save(key, raw).catch(() => {})
      return { ...raw, stale: raw.source === 'stale' || Date.now() - raw.saved >= hour }
    } catch {
      if (cached) return { ...cached, stale: true }
      throw Error('No weather')
    }
  }
  const result = request().finally(() => pending.delete(key))
  pending.set(key, result)
  return result
}
export function forInterval(raw, track, start, end) {
  return raw.rows.map((v, i) => {
    const day = v.daily.sunrise.findIndex((n) => dateKey(n * 1000) === dateKey(start))
    if (day < 0 || v.hourly.time.at(-1) * 1000 < end - 3599999 || v.hourly.time[0] * 1000 > start)
      throw Error('Outside forecast')
    return summarize(v, onTrack(track, i / 2).altitude, start, end, day)
  })
}
export async function forecast(track, start, end) {
  const last = 'last:' + track.id
  try {
    const raw = await hourly(track)
    const rows = forInterval(raw, track, start, end)
    if (!raw.stale) await save(last, { rows: [...rows], saved: raw.saved, start, end }).catch(() => {})
    return Object.assign(rows, { saved: raw.saved, stale: !!raw.stale })
  } catch {
    const old = await read(last).catch(() => null)
    return old ? Object.assign(old.rows, { saved: old.saved, stale: true, period: old.start }) : []
  }
}
export function demoForecast(track, start, index = 0) {
  const sun = sunWindow(track, start)
  const archived = track.id === snapshot.track
  const rows = snapshot.days[index].map((data, i) => ({
    ...data,
    ...sun,
    alt: onTrack(track, i / 2).altitude,
  }))
  // Other routes use the same exercise conditions, always labelled as simulated.
  return Object.assign(rows, { snapshot: archived ? snapshot.saved : null })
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
    window.addEventListener('online', update)
    const timer = setInterval(update, 1800000)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('online', update)
    }
  }, [track, start, end, demo, stamp])
  if (demo) return demoForecast(track, start)
  return data?.stamp === stamp ? data.rows : Object.assign([], { loading: true })
}
