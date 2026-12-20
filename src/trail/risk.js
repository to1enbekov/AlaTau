import { active, ttl } from './hazards'
import { trailDistance } from './geo'
export const weights = { weather: 0.32, hazards: 0.28, difficult: 0.16, readiness: 0.14, daylight: 0.1 }
const clamp = (n) => Math.min(100, Math.max(0, n))
export function weightedScore(factors) {
  return Object.keys(weights).reduce((n, k) => n + weights[k] * factors[k], 0)
}
export function weatherRisk(f) {
  if (
    !f ||
    ['gust', 'wind', 'temp', 'rain', 'snow', 'zero', 'alt', 'code'].some((k) => !Number.isFinite(f[k]))
  )
    return null
  return clamp(
    Math.max(f.code >= 95 ? 100 : 0, (f.gust - 15) * 1.5, (f.wind - 10) * 2) +
      f.rain * 6 +
      f.snow * 12 +
      Math.max(0, 5 - f.temp) * 2 +
      (f.zero < f.alt && f.rain > 0 ? 20 : 0),
  )
}
export function risk({
  track,
  forecasts = [],
  reports = [],
  members = [],
  start = Date.now(),
  end = start + track.hours * 3600000,
  hasFeed = true,
}) {
  const scores = forecasts.map(weatherRisk)
  const samples = reports.filter(
    (p) =>
      !p.example &&
      active(p, start) &&
      !['signal', 'shelter', 'spring'].includes(p.kind) &&
      trailDistance(p, track.line) <= 300,
  )
  const hazards = clamp(
    samples.reduce(
      (sum, r) =>
        sum +
        [0, 8, 20, 45, 80][r.severity] *
          (r.is_remote && r.status !== 'confirmed' ? 0.35 : 1) *
          Math.exp(-Math.max(0, start - Date.parse(r.created_at)) / (ttl[r.kind] * 3600000)) *
          (0.5 + (r.trust ?? 50) / 100),
      0,
    ),
  )
  const avg =
    members.reduce(
      (n, m) => n + 60 * (1 - (m.gear?.length || 0) / 5) + 40 * (1 - (m.experience ?? 1) / 2),
      0,
    ) / Math.max(1, members.length)
  const readiness = members.length
    ? clamp(avg + (members.length < 2 ? 25 : members.length > 10 ? 10 : 0))
    : 75
  const weatherKnown =
    forecasts.length >= 2 &&
    scores.every((v) => v !== null) &&
    forecasts.every((f) => Number.isFinite(f.sunset) && Number.isFinite(f.sunrise))
  const complete = hasFeed && weatherKnown
  const sun = forecasts[0]
  const factors = {
    weather: weatherKnown ? Math.max(...scores) : 85,
    hazards: hasFeed ? hazards : Math.max(70, hazards),
    difficult: [0, 20, 55, 90][track.difficulty],
    readiness,
    daylight: weatherKnown ? (start < sun.sunrise ? 100 : clamp((end + 7200000 - sun.sunset) / 72000)) : 100,
  }
  const score = Math.round(weightedScore(factors))
  const severe = samples.some((r) => r.severity === 4) || forecasts.some((f) => f.code >= 95)
  const level =
    severe || score >= 65
      ? 'riskRed'
      : !complete
        ? 'riskYellow'
        : score >= 35 || !members.length || factors.daylight === 100 || samples.some((r) => r.severity >= 3)
          ? 'riskYellow'
          : 'riskGreen'
  return {
    score,
    level,
    complete,
    assumed: [...(!hasFeed ? ['hazards'] : []), ...(!weatherKnown ? ['weather', 'daylight'] : [])],
    factors,
    samples,
    end,
  }
}
