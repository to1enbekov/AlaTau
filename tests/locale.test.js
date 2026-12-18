import { test, expect } from 'vitest'
import { day, clock, measure, ago, parseWall } from '../src/trail/format'
import { planTime } from '../src/trail/timing'
import { tracks } from '../src/trail/tracks'
import { ttl, label } from '../src/trail/hazards'
import { phrases } from '../src/phrases'
test('Almaty time, distance and direction-independent translations', () => {
  for (const l of ['kk', 'ru', 'en']) {
    expect(clock('2026-12-18T12:32Z', l)).toBe('17:32')
    expect(measure(7.8, 'km', 1, l)).toBe(l === 'en' ? '7.8 km' : '7,8 км')
  }
  expect(day('2026-12-18T20:00Z', 'kk')).toBe('19 жел')
  expect(ago(0, 120000)).toBe('2 мин назад')
  for (const key of Object.keys(ttl)) expect(phrases[label(key)]).toHaveLength(3)
})
test('does not recommend an overnight return, flags a late manual start', () => {
  const plan = planTime(tracks[0], null, Date.parse('2026-12-18T22:20+05:00'))
  expect(plan.starts).toMatch(/^2026-12-19/)
  expect(parseWall(plan.deadline)).toBeLessThanOrEqual(plan.sunset)
  expect(planTime(tracks[0], '2026-12-18T15:30').short).toBe(true)
})
