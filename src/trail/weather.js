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
export async function forecast(track, start, end) {
  const points = [0, 0.5, 1].map((n) => onTrack(track, n))
  const day = dateKey(start),
    key = 'v2:' + track.id + day + dateKey(end),
    last = 'last:' + track.id
  const cached = await read(key).catch(() => null)
  const parse = ({ rows, saved }) => {
    if (rows?.length !== points.length) throw Error('Missing samples')
    return Object.assign(
      rows.map((v, i) => summarize(v, points[i].altitude, start, end)),
      { saved },
    )
  }
  if (cached && cached.saved > Date.now() - 1800000) return parse(cached)
  try {
    if (!pending.has(key)) {
      const params = new URLSearchParams({
        latitude: points.map((p) => p.lat).join(','),
        longitude: points.map((p) => p.lon).join(','),
        elevation: points.map((p) => p.altitude).join(','),
        timezone: 'Asia/Almaty',
        timeformat: 'unixtime',
        hourly: fields,
        daily: 'sunrise,sunset',
        start_date: day,
        end_date: dateKey(end),
      })
      pending.set(
        key,
        fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal: AbortSignal.timeout(8500) })
          .then(async (res) => {
            if (!res.ok) throw Error('forecast')
            return { rows: await res.json(), saved: Date.now() }
          })
          .finally(() => pending.delete(key)),
      )
    }
    const raw = await pending.get(key),
      rows = parse(raw)
    await Promise.all([save(key, raw), save(last, { rows: [...rows], saved: raw.saved, start, end })]).catch(
      () => {},
    )
    return rows
  } catch {
    if (cached) return Object.assign(parse(cached), { stale: true })
    const old = await read(last).catch(() => null)
    if (old) return Object.assign(old.rows, { saved: old.saved, stale: true, period: old.start })
    return []
  }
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
