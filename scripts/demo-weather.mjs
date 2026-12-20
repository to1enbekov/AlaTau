import { loadEnv } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: apikey } = loadEnv('development', process.cwd())
const points = JSON.parse(readFileSync('supabase/functions/weather/points.json', 'utf8')).furmanov
const r = await fetch(url + '/functions/v1/weather?track=furmanov', { headers: { apikey } })
assert.equal(r.status, 200)
const { rows, saved, source } = await r.json()
assert.notEqual(source, 'stale')
const days = Array.from({ length: 7 }, (_, i) =>
  rows.map(({ hourly: h }, j) => {
    const extreme = (k, fn = Math.max) => fn(...h[k].slice(i * 24 + 8, i * 24 + 17))
    const data = {
      alt: points[j][2],
      wind: extreme('wind_speed_10m'),
      gust: extreme('wind_gusts_10m'),
      temp: extreme('temperature_2m', Math.min),
      rain: extreme('precipitation'),
      snow: extreme('snowfall'),
      zero: extreme('freezing_level_height', Math.min),
      code: extreme('weather_code'),
    }
    assert(Object.values(data).every(Number.isFinite))
    return data
  }),
)
writeFileSync(
  'src/trail/forecast-demo.json',
  JSON.stringify({ source: 'Open-Meteo', track: 'furmanov', saved, days }, null, 2) + '\n',
)
