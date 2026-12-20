import { readFileSync, writeFileSync } from 'node:fs'
import { distance } from '../src/trail/geo.js'
const tracks = JSON.parse(readFileSync('src/trail/tracks.json', 'utf8')).features
const result = {}
for (const {
  geometry: { coordinates: line },
  properties: { id },
} of tracks) {
  const d = [0]
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + distance(line[i - 1], line[i]))
  const mid = d.at(-1) / 2,
    i = d.findIndex((x) => x >= mid),
    f = (mid - d[i - 1]) / (d[i] - d[i - 1])
  const half = line[i].map((v, j) => line[i - 1][j] * (1 - f) + v * f)
  result[id] = [line[0], half, line.at(-1)].map(([x, y, z]) => [+y.toFixed(5), +x.toFixed(5), Math.round(z)])
}
writeFileSync('supabase/functions/weather/points.json', JSON.stringify(result, null, 2) + '\n')
