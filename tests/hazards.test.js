import { it, expect } from 'vitest'
import { active, assessment, reputation, ttl } from '../src/trail/hazards'
it('expires at TTL and never reopens a closed report', () => {
  expect(ttl.damage).toBeGreaterThan(ttl.storm)
  expect(active({ status: 'confirmed', expires_at: new Date(1).toISOString() }, 1)).toBe(false)
  expect(assessment([], 'closed')).toBe('closed')
})
it('weights votes and credits only a transition', () => {
  const votes = [
    { present: true, trust: 80 },
    { present: true, trust: 20 },
  ]
  expect(assessment([{ present: true, trust: 50 }])).toBe('confirmed')
  expect(assessment([{ present: true, trust: 30 }])).toBe('new')
  expect(assessment([{ present: false, trust: 50 }])).toBe('new')
  expect(assessment(votes)).toBe('confirmed')
  expect(assessment(votes.map((v) => ({ ...v, present: false })))).toBe('closed')
  expect(reputation(99, 'new', 'confirmed')).toBe(100)
  expect(reputation(40, 'confirmed', 'confirmed')).toBe(40)
  expect(reputation(2, 'new', 'closed')).toBe(0)
})
