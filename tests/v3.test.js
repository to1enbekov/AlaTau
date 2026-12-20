import { expect, test } from 'vitest'
import { setup, demoStart, frame } from '../src/trail/scenario'
import { activeGroup } from '../src/trail/separation'
import { byId } from '../src/trail/tracks'
import { demoForecast } from '../src/trail/weather'
import { viewportFor } from '../src/trail/geo'
test('a night-time demo has a fixed morning start and meaningful progress', () => {
  for (const time of ['01:18', '23:59']) {
    const now = Date.parse('2026-12-20T' + time + ':00+05:00')
    const data = setup(now)
    expect(data.groups[0].starts_at).toBe('2026-12-20T03:00:00.000Z')
    expect(activeGroup(data.groups[0], now)).toBe(true)
    expect(frame(10, now, data).checks).toHaveLength(3)
    expect(frame(10, now, data).messages.at(-1).created_at).toBe('2026-12-20T04:15:00.000Z')
    const f = demoForecast(byId('furmanov'), demoStart(now))
    expect(f.snapshot).toBeGreaterThan(0)
    expect(f.map((p) => p.alt)).toEqual([1683, 2112, 3041])
  }
})
test('map selection reverses the projected position', () => {
  for (const track of ['furmanov', 'shym', 'turgen'].map(byId)) {
    const { projection, unproject } = viewportFor(track)
    const [x, y] = track.line[0]
    const p = unproject(projection([x, y]))
    expect(p.lon).toBeCloseTo(x, 6)
    expect(p.lat).toBeCloseTo(y, 6)
  }
})
