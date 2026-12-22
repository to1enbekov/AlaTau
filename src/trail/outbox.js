import { openDB } from 'idb'
let connection
function db() {
  return (connection ??= openDB('alatau-queue', 1, {
    upgrade(d) {
      d.createObjectStore('actions', { keyPath: 'key' })
      d.createObjectStore('snapshots')
      d.createObjectStore('packages')
    },
  }))
}
export const saveSnapshot = async (key, data) => (await db()).put('snapshots', data, key)
export const loadSnapshot = async (key) => (await db()).get('snapshots', key)
export const purge = async (key) => (await db()).delete('snapshots', key)
// Everything this device keeps for a deleted account.
export async function forget(owner) {
  const d = await db()
  await Promise.all([d.delete('snapshots', owner), d.delete('snapshots', 'record:' + owner)])
  for (const store of ['actions', 'packages'])
    for (const key of await d.getAllKeys(store)) if (key.startsWith(owner + ':')) await d.delete(store, key)
  const saved = (await globalThis.caches?.keys()) || []
  await Promise.all(saved.filter((k) => k.startsWith('trail-' + owner + ':')).map((k) => caches.delete(k)))
}
export const packageFor = async (key) => (await db()).get('packages', key)
export const savePackage = async (key, pack) => (await db()).put('packages', pack, key)
export const removePackage = async (key) => (await db()).delete('packages', key)
export async function pending(owner) {
  return (await (await db()).getAll('actions'))
    .filter((a) => a.owner === owner)
    .sort((a, b) => a.at - b.at || Number(a.type === 'cancel') - Number(b.type === 'cancel'))
}
export async function enqueue(owner, type, data, photo) {
  const key = owner + ':' + type + ':' + (data.id || data.rid)
  // WebKit may reject Blob or File values in IndexedDB. Supabase Storage also accepts raw bytes.
  const storedPhoto = photo instanceof Blob ? await photo.arrayBuffer() : photo
  const record = { key, owner, type, data, photo: storedPhoto, at: Date.now(), attempts: 0 }
  const d = await db()
  await d.put('actions', record)
  return record
}
export async function remove(key) {
  await (await db()).delete('actions', key)
}
// Only an explicit refusal by the server is final. A dead connection in the mountains
// can last for hours, so everything else (no code, timeouts, 5xx, expired token) is retried.
export function refused(error, type) {
  if (/rate limit/i.test(error?.message || '')) return type !== 'group_messages'
  if (/^(22|23|42)|^P0001$/.test(error?.code || '')) return true
  const http = Number(error?.statusCode)
  return http >= 400 && http < 500 && ![401, 408, 429].includes(http)
}
const wait = (type, attempts) =>
  Math.min(['sos_events', 'cancel'].includes(type) ? 15000 : 300000, 2000 * 2 ** attempts)
// `force` ignores the back-off: used when the phone has just come back online.
export async function drain(owner, send, now = Date.now(), force = false) {
  const d = await db(),
    rows = await pending(owner),
    blocked = new Set()
  for (const row of rows) {
    if (row.type === 'cancel' && blocked.has(row.data.id)) continue
    if (row.failed || (!force && row.retry > now)) {
      blocked.add(row.data.id)
      continue
    }
    if (row.type === 'sos_events' && now - row.at > 7200000) {
      await d.put('actions', { ...row, failed: 'SOS expired' })
      continue
    }
    try {
      await send(row)
      await remove(row.key)
    } catch (e) {
      if (e.code === '23505' && ['sos_events', 'group_messages', 'checkins', 'vote'].includes(row.type)) {
        await remove(row.key)
        continue
      }
      const attempts = row.attempts + 1
      await d.put('actions', {
        ...row,
        attempts,
        failed: refused(e, row.type) ? e.message || 'Rejected' : null,
        retry: now + wait(row.type, attempts),
      })
      blocked.add(row.data.id)
    }
  }
  return pending(owner)
}
