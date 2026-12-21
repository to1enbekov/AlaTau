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
  let bitmap, url
  try {
    bitmap = await globalThis.createImageBitmap?.(file).catch(() => null)
    let image = bitmap
    if (!image) {
      url = URL.createObjectURL(file)
      image = new Image()
      image.src = url
      await image.decode()
    }
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(Error('JPEG'))), 'image/jpeg', 0.75),
    )
  } finally {
    bitmap?.close()
    if (url) URL.revokeObjectURL(url)
  }
}
