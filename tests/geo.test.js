import { it, expect } from 'vitest'
import { tracks } from '../src/trail/tracks'
import { distance, trailDistance, trailProgress, projection, unproject } from '../src/trail/geo'
it('retains contiguous OSM paths and valid DEM samples', () => {
  for (const { line, meters, ways } of tracks) {
    expect(ways.length).toBeGreaterThan(1)
    let total = 0
    line.forEach((p, i) => {
      expect(p[2]).toBeGreaterThan(0)
      expect(distance(p, unproject(projection(p)))).toBeLessThan(0.01)
      if (i) total += distance(line[i - 1], p)
    })
    expect(Math.abs(total - meters)).toBeLessThan(50)
    expect(trailDistance(line[10], line)).toBeLessThan(0.001)
  }
})
it('projects between track points and measures the remaining distance along the track', () => {
  const line = [
    [77, 43],
    [77, 43.002],
    [77.003, 43.002],
  ]
  const start = trailProgress({ lon: 77, lat: 43 }, line)
  const middle = trailProgress({ lon: 77, lat: 43.001 }, line)
  const away = trailProgress({ lon: 77.001, lat: 43.001 }, line)
  expect(middle.meters).toBeLessThan(0.001)
  expect(start.remaining - middle.remaining).toBeCloseTo(distance(line[0], [77, 43.001]))
  expect(away.meters).toBeGreaterThan(70)
  expect(trailProgress(line.at(-1), line).remaining).toBeLessThan(0.001)
})
