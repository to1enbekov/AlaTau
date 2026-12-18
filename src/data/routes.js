import { tracks } from '../trail/tracks'
// Compatibility identifiers for bookmarks and builder links from v1.
export const oldIds = { furmanov: 1, bao: 2, charyn: 4, kolsai: 5 }
export const routes = tracks.map((track) => ({
  id: oldIds[track.id] || track.id,
  track: track.id,
  get title() {
    return track.title
  },
  get description() {
    return track.description
  },
  difficulty: ['', 'easy', 'medium', 'hard'][track.difficulty],
  distance_km: Math.round(track.meters / 100) / 10,
  elevation_m: Math.max(...track.line.map((p) => p[2])),
  image: track.image,
  images_json: [track.image],
}))
