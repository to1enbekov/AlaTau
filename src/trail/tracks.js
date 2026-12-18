import raw from './tracks.json'
export const tracks = raw.features.map(({ properties, geometry }) => ({
  ...properties,
  line: geometry.coordinates,
}))
export const byId = (id) => tracks.find((t) => t.id === id) || tracks[0]
export const onTrack = (track, progress) => {
  const [lon, lat, altitude] =
    track.line[Math.round(Math.min(1, Math.max(0, progress)) * (track.line.length - 1))]
  return { lon, lat, altitude }
}
