import SunCalc from 'suncalc'
import { wallTime, parseWall } from './format'
export function sunWindow(track, instant) {
  const noon = new Date(wallTime(instant).slice(0, 10) + 'T12:00:00+05:00')
  const [lon, lat] = track.line[0]
  const { sunrise, sunset } = SunCalc.getTimes(noon, lat, lon)
  return { sunrise: +sunrise, sunset: +sunset }
}
export function planTime(track, value, now = Date.now()) {
  const start = value ? parseWall(value) : now
  const { sunset, sunrise } = sunWindow(track, start)
  const desired = start + (track.hours + 1) * 3600000
  if (!value && (desired > sunset || start < sunrise)) {
    const target = start < sunrise ? sunrise : sunWindow(track, start + 86400000).sunrise
    return planTime(track, wallTime(target + 900000), now)
  }
  return {
    starts: wallTime(start),
    deadline: wallTime(Math.min(sunset, desired)),
    sunset,
    short: desired > sunset,
  }
}
