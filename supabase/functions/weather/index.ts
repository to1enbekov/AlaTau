import { admin, json } from '../_shared/api.ts'
import routes from './points.json' with { type: 'json' }
const hourly =
  'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,snowfall,freezing_level_height,weather_code'
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  if (req.method !== 'GET') return json({}, 405)
  const id = new URL(req.url).searchParams.get('track') || ''
  if (!Object.hasOwn(routes, id)) return json({ error: 'track' }, 400)
  const points = routes[id as keyof typeof routes],
    keys = points.map((p) => p.join(':'))
  const db = admin()
  const cached = async () => {
    const { data } = await db.from('weather_cache').select('point,saved,data').in('point', keys)
    if (!data || !keys.every((k) => data.some((r) => r.point === k && r.saved && r.data))) return null
    return {
      saved: Math.min(...data.map((r) => Date.parse(r.saved))),
      rows: keys.map((k) => data.find((r) => r.point === k)!.data),
    }
  }
  const fresh = (d: { saved: number } | null) => d && Date.now() - d.saved < 3600000
  let previous = await cached()
  if (fresh(previous)) return json({ ...previous, source: 'cache' })
  const lock = await db.rpc('forecast_lease', { points: keys })
  if (lock.error) return json({ error: 'storage' }, 503)
  if (lock.data) {
    const col = (i: number) => points.map((row) => row[i]).join(',')
    const params = new URLSearchParams({
      latitude: col(0),
      longitude: col(1),
      elevation: col(2),
      timezone: 'Asia/Almaty',
      timeformat: 'unixtime',
      hourly,
      daily: 'sunrise,sunset',
      forecast_days: '9',
    })
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
        signal: AbortSignal.timeout(8500),
      })
      if (!response.ok) throw Error(String(response.status))
      const rows = await response.json()
      if (
        !Array.isArray(rows) ||
        rows.length !== 3 ||
        !rows.every(
          (r) =>
            r.hourly?.time?.length >= 192 &&
            r.daily?.sunrise?.length >= 8 &&
            r.daily?.sunset?.length >= 8 &&
            hourly.split(',').every((k) => r.hourly[k]?.some(Number.isFinite)),
        )
      )
        throw Error('incomplete')
      const saved = Date.now()
      const { error } = await db.from('weather_cache').upsert(
        keys.map((point, i) => ({
          point,
          saved: new Date(saved).toISOString(),
          data: rows[i],
          retry_at: null,
        })),
      )
      if (error) throw Error('storage')
      return json({ rows, saved, source: 'open-meteo' })
    } catch (error) {
      const backoff = error instanceof Error && error.message === '429' ? 3600 : 120
      await db
        .from('weather_cache')
        .update({ retry_at: new Date(Date.now() + backoff * 1000).toISOString() })
        .in('point', keys)
    }
  } else {
    for (let i = 0; i < 5 && !previous; i++) {
      await pause(500)
      previous = await cached()
    }
  }
  return previous
    ? json({ ...previous, source: fresh(previous) ? 'cache' : 'stale' })
    : json({ error: 'forecast unavailable' }, 503)
})
