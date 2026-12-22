import { it, expect } from 'vitest'
import { localStatus, tokenFrom } from '../src/trail/watchStatus'
import { setup, frame } from '../src/trail/scenario'
import { phrases } from '../src/phrases'
import card from '../src/trail/WatchCard.jsx?raw'
const base = Date.parse('2026-06-20T09:00:00+05:00')
it('accepts only a full token from the address', () => {
  const token = '0f8fad5b-d9cb-469f-a165-70867728950e'
  expect(tokenFrom('#' + token)).toBe(token)
  for (const bad of ['', '#', '#' + token.slice(1), '#' + token + '/x', '#<script>'])
    expect(tokenFrom(bad)).toBe(null)
})
it('shows the state of a hike without positions', () => {
  const s = { ...setup(base) }
  Object.assign(s, frame(12, base, s))
  const g = s.groups[0]
  const view = (extra = {}, hike = {}, time = s.demoTime) =>
    localStatus({ ...s, ...extra }, { ...g, ...hike }, 'me', time)
  expect(view()).toMatchObject({ state: 'active', passed: 1, total: 3 })
  expect(JSON.stringify(view())).not.toMatch(/"(lat|lon|gps|battery)"/)
  expect(view({}, {}, Date.parse(g.starts_at) - 1).state).toBe('planned')
  const due = Date.parse(g.deadline) + g.buffer_minutes * 60000
  expect(view({}, {}, due).state).toBe('active')
  expect(view({}, {}, due + 1).state).toBe('late')
  expect(view({}, { returned_at: g.deadline }, due + 1).state).toBe('returned')
  // Another member's SOS is not this person's status.
  expect(view({ sos: [{ user_id: 'dana' }] }).state).toBe('active')
  expect(view({ sos: [{ user_id: 'me' }] }, { returned_at: g.deadline }).state).toBe('sos')
  expect(view({ sos: [{ user_id: 'me', cancelled_at: g.deadline }] }).state).toBe('active')
})
it('has texts for every state of the card', () => {
  const keys = [...card.matchAll(/'(watch[A-Za-z]+)'/g)].map((m) => m[1])
  expect(keys.length).toBeGreaterThan(10)
  for (const key of keys) expect(phrases[key], key).toHaveLength(3)
})
