import { it, expect } from 'vitest'
import { tracks } from '../src/trail/tracks'
import { distance, trailDistance, projection, unproject } from '../src/trail/geo'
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
