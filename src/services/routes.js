import { tracks } from '../trail/tracks'
export function findRoutes(query, level) {
  const term = query.trim().toLocaleLowerCase()
  return tracks.filter(
    (r) =>
      (!level || r.difficulty === level) &&
      (r.title + ' ' + r.description).toLocaleLowerCase().includes(term),
  )
}
