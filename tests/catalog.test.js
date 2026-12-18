import { it, expect } from 'vitest'
import { tracks, onTrack } from '../src/trail/tracks'
import { routes } from '../src/data/routes'
import { distance } from '../src/trail/geo'
it('uses identical OSM geometries and calculated statistics for every catalogue entry', () => {
  expect(tracks).toHaveLength(15)
  tracks.forEach((r, i) => {
    const len = r.line.slice(1).reduce((s, p, j) => s + distance(p, r.line[j]), 0)
    expect(Math.round(len)).toBe(r.meters)
    expect(r.ascent - r.descent).toBe(r.line.at(-1)[2] - r.line[0][2])
    expect(routes[i].track).toBe(r.id)
    expect(r.ways.length).toBeGreaterThan(0)
    expect(onTrack(r, 1).lon).toBeCloseTo(r.line.at(-1)[0], 5)
  })
})
