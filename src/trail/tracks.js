import names from './names.json'
import { distance } from './geo'
const localeIndex = () =>
  typeof document === 'undefined' ? 0 : Math.max(0, ['ru', 'kk', 'en'].indexOf(document.documentElement.lang))
import raw from './tracks.json'
export const tracks = raw.features.map(({ properties, geometry }) => ({
  ...properties,
  get title() {
    return names[properties.id][0][localeIndex()]
  },
  get description() {
    return names[properties.id][1][localeIndex()]
  },
  image: '/art/' + properties.id + '.svg',
  road: ['shym', 'kok', 'talgar', 'butakov', 'ayusai', 'turgen'].includes(properties.id),
  line: geometry.coordinates,
}))
export const byId = (id) => tracks.find((t) => t.id === id) || tracks[0]
const lengths = new WeakMap()
export function onTrack(track, progress) {
  let arc = lengths.get(track)
  if (!arc) {
    arc = [0]
    for (let i = 1; i < track.line.length; i++)
      arc.push(arc[i - 1] + distance(track.line[i - 1], track.line[i]))
    lengths.set(track, arc)
  }
  const target = Math.max(0, Math.min(1, progress)) * arc.at(-1)
  const i = Math.max(
    1,
    arc.findIndex((d) => d >= target),
  )
  const k = (target - arc[i - 1]) / (arc[i] - arc[i - 1] || 1)
  const [lon, lat, alt] = track.line[i].map((v, j) => track.line[i - 1][j] * (1 - k) + v * k)
  return { lon, lat, altitude: Math.round(alt) }
}
