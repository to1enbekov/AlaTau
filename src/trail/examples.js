import { tracks, onTrack } from './tracks'
import { ttl } from './hazards'
const samples = [
  ['ice', 2, 8],
  ['rockfall', 3, 45],
  ['signal', 1, 72],
  ['damage', 2, 110],
  ['spring', 1, 150],
  ['offline', 1, 235],
  ['animals', 2, 300],
  ['shelter', 1, 420],
  ['water', 2, 510],
  ['ice', 3, 774],
  ['rockfall', 2, 1310],
  ['damage', 3, 2200],
  ['signal', 1, 4150],
  ['shelter', 1, 5200],
  ['spring', 1, 8100],
]
export function examples(base = Date.now()) {
  return samples.map(([kind, severity, age], i) => {
    const route = tracks[i % tracks.length],
      created = base - age * 60000
    const status = i === 3 ? 'review' : i % 4 === 0 ? 'new' : 'confirmed'
    return {
      example: true,
      id: 'sample-' + i,
      user_id: 'guest-' + (i % 8),
      kind,
      severity,
      status,
      ...onTrack(route, 0.12 + ((i * 7) % 15) * 0.055),
      track: route.id,
      note: ['dryTrail', 'ridgeNote', 'slopeNote'][i % 3],
      trust: 40 + i * 3,
      created_at: new Date(created).toISOString(),
      expires_at: new Date(created + ttl[kind] * 3600000).toISOString(),
      confirmed_at: status === 'confirmed' ? new Date(created + (6 + i) * 60000).toISOString() : null,
      votes: Array.from({ length: status === 'confirmed' ? 2 + (i % 3) : i % 2 }, () => ({
        trust: 55,
        present: true,
      })),
    }
  })
}
export function adminExamples(base) {
  const groups = tracks.slice(0, 3).map((track, i) => ({
    id: 'example-' + i,
    title: track.title,
    track: track.id,
    starts_at: new Date(base - 36e5).toISOString(),
    deadline: new Date(base + 72e5).toISOString(),
  }))
  return { groups, sos: [{ id: 'sample-sos', kind: 'injury', ...onTrack(tracks[0], 0.63) }] }
}

export function trainingRows(rows, base = Date.now()) {
  return rows
    .filter((r) => r.example && r.status !== 'review')
    .map((r, i) => {
      const created = base - r.age_minutes * 60000
      const track = tracks.find((t) => t.id === r.track)
      if (!track) return null
      return {
        ...r,
        id: 'sample-' + r.track,
        user_id: 'example',
        ...onTrack(track, r.fraction),
        trust: 50,
        note: ['dryTrail', 'ridgeNote', 'slopeNote'][i % 3],
        created_at: new Date(created).toISOString(),
        expires_at: new Date(created + ttl[r.kind] * 3600000).toISOString(),
        votes: Array.from({ length: r.confirmations }, () => ({ trust: 50, present: true })),
      }
    })
    .filter(Boolean)
}
