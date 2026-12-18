import { it, expect } from 'vitest'
import { risk, weights, weatherRisk } from '../src/trail/risk'
import { tracks, onTrack } from '../src/trail/tracks'
const track = tracks[0],
  start = 1e9
const f = {
  temp: 10,
  wind: 5,
  gust: 10,
  snow: 0,
  rain: 0,
  zero: 4000,
  alt: 2400,
  code: 3,
  sunrise: 1,
  sunset: 2e9,
}
const input = { track, start, forecasts: [f, f], members: [] }
it('normalizes weights and blocks green on missing or severe inputs', () => {
  expect(Object.values(weights).reduce((a, b) => a + b)).toBeCloseTo(1)
  expect(risk({ ...input, forecasts: [] }).score).toBeGreaterThanOrEqual(35)
  expect(risk({ ...input, hasFeed: false }).level).toBe('riskYellow')
  expect(risk({ ...input, forecasts: [f, { ...f, code: 95 }] }).level).toBe('riskRed')
  expect(weatherRisk({ ...f, gust: 110 })).toBe(100)
})
it('applies exponential decay, distance, trust, group and daylight', () => {
  const r = {
    ...onTrack(track, 0.5),
    status: 'confirmed',
    severity: 3,
    kind: 'rockfall',
    trust: 50,
    created_at: new Date(start).toISOString(),
    expires_at: new Date(start + 10000).toISOString(),
  }
  const factor = (over) => risk({ ...input, reports: [{ ...r, ...over }] }).factors.hazards
  expect(factor({})).toBe(45)
  expect(factor({ trust: 90 })).toBeGreaterThan(45)
  expect(factor({ created_at: new Date(0).toISOString() })).toBeLessThan(45)
  expect(factor({ lat: 0 })).toBe(0)
  expect(risk({ ...input, end: 2e9 }).factors.daylight).toBe(100)
  expect(
    risk({ ...input, members: Array(2).fill({ gear: Array(5), experience: 2 }) }).factors.readiness,
  ).toBe(0)
})
