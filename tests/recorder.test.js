import { it, expect } from 'vitest'
import { bearing, statistics, gpx } from '../src/trail/recorder'
it('exports ordered WGS84 samples and computes ascent without null elevations', () => {
  const points = [
    { lat: 0, lon: 0, altitude: null },
    { lat: 0, lon: 1, altitude: 100 },
    { lat: 0, lon: 2, altitude: 125 },
  ]
  expect(bearing(points[0], points[1])).toBe(90)
  expect(statistics(points).climb).toBe(25)
  expect(gpx(points).match(/<trkpt /g)).toHaveLength(3)
  expect(gpx(points)).not.toContain('null')
})
