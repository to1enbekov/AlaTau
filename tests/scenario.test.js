import { it, expect } from 'vitest'
import { setup, frame } from '../src/trail/scenario'
import { warnings } from '../src/trail/separation'
it('shows four hikers, a real split, a confirmation, a training SOS and cleanup', () => {
  const base = Date.now()
  let s = setup(base)
  for (const t of [0, 10, 20, 30, 40, 50, 60]) {
    s = { ...s, ...frame(t, base, s) }
    if (t === 0) expect(s.positions.length).toBe(4)
    if (t === 10) expect(warnings(s).some((x) => x.user_id === 'dana')).toBe(true)
    if (t >= 10 && t < 60) expect(s.positions[3].progress).toBeLessThan(s.positions[0].progress)
    if (t === 20) expect(s.reports[0].status).toBe('new')
    if (t === 30) expect(s.reports[0].status).toBe('confirmed')
    if (t === 40) expect(s.sos[0].id).toBe('training')
  }
  expect(s.sos).toHaveLength(0)
  expect(s.positions).toHaveLength(0)
})
