export const ttl = {
  avalanche: 24,
  rockfall: 48,
  water: 18,
  ice: 36,
  damage: 504,
  animals: 12,
  lost: 12,
  storm: 3,
  closed: 168,
  spring: 720,
  shelter: 720,
  signal: 168,
  offline: 168,
}
export const levels = ['low', 'medium', 'high', 'critical']
export const label = (k) => (k === 'offline' ? 'offlinePin' : k)
export function assessment(votes, previous = 'new') {
  if (['closed', 'expired', 'hidden'].includes(previous)) return previous
  const sum = votes.reduce((sum, v) => sum + (v.present ? 1 : -1) * (0.5 + v.trust / 100), 0)
  return sum >= 1 ? 'confirmed' : sum <= -2 ? 'closed' : previous
}
export function reputation(score, from, to, distant = false) {
  return Math.max(
    0,
    Math.min(
      100,
      score +
        (from === to
          ? 0
          : to === 'confirmed'
            ? distant
              ? 1
              : 3
            : to === 'closed'
              ? distant
                ? -2
                : -5
              : 0),
    ),
  )
}
export const active = (report, time = Date.now()) =>
  ['new', 'confirmed'].includes(report.status) && Date.parse(report.expires_at) > time
export async function compress(file) {
  if (!file) return null
  const img = await createImageBitmap(file)
  const canvas = document.createElement('canvas'),
    scale = Math.min(1, 1280 / Math.max(img.width, img.height))
  canvas.width = img.width * scale
  canvas.height = img.height * scale
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('JPEG'))), 'image/jpeg', 0.75),
  )
}
