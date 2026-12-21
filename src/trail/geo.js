export const xy = (p) => (Array.isArray(p) ? p : [p.lon, p.lat])
export function distance(a, b) {
  const [x, y] = xy(a),
    [u, v] = xy(b),
    r = Math.PI / 180
  const h =
    Math.sin(((v - y) * r) / 2) ** 2 + Math.cos(y * r) * Math.cos(v * r) * Math.sin(((u - x) * r) / 2) ** 2
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)))
}
function closestSegment(p, track) {
  const [lon, lat] = xy(p),
    k = Math.cos((lat * Math.PI) / 180)
  let best = { meters: Infinity, index: 0, fraction: 0 }
  for (let i = 1; i < track.length; i++) {
    const [x, y] = track[i - 1],
      dx = (track[i][0] - x) * k,
      dy = track[i][1] - y
    const u = (lon - x) * k,
      v = lat - y,
      t = Math.min(1, Math.max(0, (u * dx + v * dy) / (dx * dx + dy * dy || 1)))
    const meters = Math.hypot(u - t * dx, v - t * dy) * 111195
    if (meters < best.meters) best = { meters, index: i, fraction: t }
  }
  return best
}
export function trailDistance(p, track) {
  return closestSegment(p, track).meters
}
export function trailProgress(p, track) {
  const { meters, index, fraction } = closestSegment(p, track)
  if (!index) return { meters, remaining: Infinity }
  let remaining = (1 - fraction) * distance(track[index - 1], track[index])
  for (let i = index + 1; i < track.length; i++) remaining += distance(track[i - 1], track[i])
  return { meters, remaining }
}
export const bounds = [77.046, 43.119, 77.147, 43.185]
export const projection = ([x, y]) => [((x - bounds[0]) / 0.101) * 1000, ((bounds[3] - y) / 0.066) * 900]
export const unproject = ([x, y]) => ({
  lon: bounds[0] + (x / 1000) * 0.101,
  lat: bounds[3] - (y / 900) * 0.066,
})

export function viewportFor(track) {
  const fixed = ['furmanov', 'panorama', 'kim'].includes(track.id)

  if (fixed) return { projection, unproject, fixed }
  const xs = track.line.map((p) => p[0]),
    ys = track.line.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.max(...ys)
  const w = Math.max(...xs) - x || 0.001,
    h = y - Math.min(...ys) || 0.001
  return {
    fixed,
    projection: ([a, b]) => [125 + ((a - x) * 750) / w, 190 + ((y - b) * 500) / h],
    unproject: ([a, b]) => ({ lon: x + ((a - 125) * w) / 750, lat: y - ((b - 190) * h) / 500 }),
  }
}
