import { distance } from './geo'
export function bearing(a, b) {
  const r = Math.PI / 180,
    lat = a.lat * r,
    other = b.lat * r,
    dl = (b.lon - a.lon) * r
  return (
    (Math.atan2(
      Math.sin(dl) * Math.cos(other),
      Math.cos(lat) * Math.sin(other) - Math.sin(lat) * Math.cos(other) * Math.cos(dl),
    ) /
      r +
      360) %
    360
  )
}
export function nearest(gps, line) {
  return line.reduce((best, [lon, lat, altitude]) => {
    const point = { lon, lat, altitude }
    const meters = distance(gps, point)
    return !best || meters < best.meters ? { ...point, meters } : best
  }, null)
}
export function statistics(points) {
  return points.reduce(
    (s, p, i) => {
      if (i) {
        s.meters += distance(points[i - 1], p)
        if (Number.isFinite(p.altitude) && Number.isFinite(points[i - 1].altitude))
          s.climb += Math.max(0, p.altitude - points[i - 1].altitude)
      }
      return s
    },
    { meters: 0, climb: 0 },
  )
}
export function gpx(points) {
  const rows = points.map(
    (p) =>
      '<trkpt lat="' +
      Number(p.lat) +
      '" lon="' +
      Number(p.lon) +
      '">' +
      (p.altitude == null ? '' : '<ele>' + Number(p.altitude) + '</ele>') +
      (p.at ? '<time>' + new Date(p.at).toISOString() + '</time>' : '') +
      '</trkpt>',
  )
  return (
    '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="AlaTau" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>AlaTau</name><trkseg>' +
    rows.join('') +
    '</trkseg></trk></gpx>'
  )
}
export function downloadGPX(points, name) {
  const url = URL.createObjectURL(new Blob([gpx(points)], { type: 'application/gpx+xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name + '.gpx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
