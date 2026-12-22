import { thumbnail } from './photos'
import { updateLocal } from './local'
import { drain, enqueue, pending, remove } from './outbox'
import { get, set, remote, uid, unwrap, now } from './state'
import { refresh } from './refresh'
import { assessment, reputation, ttl } from './hazards'
import i18n from '../i18n'
function localChange(s, type, data, photo) {
  const row = { ...data, user_id: uid(), created_at: data.created_at || now() }
  if (type === 'sos_events') return { sos: [row, ...s.sos] }
  if (type === 'cancel') return { sos: s.sos.filter((x) => x.id !== data.id) }
  if (type === 'group_messages') return { messages: [...s.messages, row] }
  if (type === 'checkins') return { checks: [...s.checks, row] }
  if (type === 'report') {
    const status = /https?:|казино|casino/i.test(row.description) ? 'review' : 'new'
    const report = {
      ...row,
      status,
      photo: typeof photo === 'string' ? photo : photo ? URL.createObjectURL(photo) : null,
      trust: 50,
      expires_at: new Date(Date.parse(row.created_at) + ttl[row.kind] * 3600000).toISOString(),
    }
    return { reports: [report, ...s.reports] }
  }
  if (type === 'vote') {
    const r = s.reports.find((r) => r.id === data.rid)
    if (r.user_id === uid() || r.voted) throw Error(i18n.t('alreadyVoted'))
    const votes = [...(r.votes || []), { present: data.yes, trust: 50 }]
    const status = assessment(votes, r.status)
    return {
      reports: s.reports.map((p) =>
        p.id === r.id
          ? { ...r, status, votes, voted: true, trust: reputation(r.trust, r.status, status, r.is_remote) }
          : p,
      ),
    }
  }
}
export async function deliver(type, data, photo) {
  const db = remote()
  if (type === 'report') {
    const payload = { ...data }
    if (photo) {
      payload.photo = uid() + '/' + data.id + '.jpg'
      const { error } = await db.storage
        .from('hazards')
        .upload(payload.photo, photo, { contentType: 'image/jpeg' })
      if (error && String(error.statusCode) !== '409') throw error
    }
    const rid = await unwrap(db.rpc('report', { payload }))
    if (rid === data.id && photo && data.photoAI === true)
      db.functions
        .invoke('guide', { body: { mode: 'moderate', report: rid, locale: i18n.language } })
        .catch(() => {})
    else if (rid === data.id && !photo && payload.description)
      db.functions
        .invoke('guide', { body: { mode: 'moderate', report: rid, locale: i18n.language } })
        .catch(() => {})
    return rid
  }
  if (type === 'vote') return unwrap(db.rpc('vote', data))
  if (type === 'cancel')
    return unwrap(db.from('sos_events').update({ cancelled_at: data.cancelled_at }).eq('id', data.id))
  if (['checkins', 'group_messages', 'sos_events'].includes(type)) return unwrap(db.from(type).insert(data))
  throw Error(type)
}

let flushing
export async function retry(force = false) {
  const owner = uid()
  if (!remote() || !get().userId) return
  if (flushing) await flushing
  if (uid() !== owner) return
  const run = async () => {
    const rows = await pending(owner)
    if (!rows.length) {
      if (get().queue.length) set({ queue: [] })
      return
    }
    if (!navigator.onLine) {
      set({ queue: rows })
      return
    }
    const queue = await drain(
      owner,
      async (row) => {
        if (uid() !== owner || !remote()) throw Error('session')
        return deliver(row.type, row.data, row.photo)
      },
      Date.now(),
      force,
    )
    if (owner !== uid()) return
    set({ queue })
    if (queue.length < rows.length) await refresh().catch(() => {})
  }
  flushing = run()
  try {
    await flushing
  } finally {
    flushing = null
  }
}
export async function submit(type, data, photo) {
  if (!remote()) {
    const image = photo ? await thumbnail(photo) : null
    await updateLocal((s) => localChange(s, type, data, image))
    return get().demo ? 'demoOnly' : 'local'
  }
  if (!get().userId) throw Error(i18n.t('authRequired'))
  const owner = uid()
  if (type === 'cancel') {
    const event = (await pending(owner)).find((row) => row.type === 'sos_events' && row.data.id === data.id)
    if (event && !flushing && !event.attempts) {
      await remove(event.key)
      set({ queue: await pending(owner), sos: get().sos.filter((x) => x.id !== data.id) })
      return 'cancel'
    }
  }
  const record = await enqueue(owner, type, data, photo)
  if (!navigator.onLine || type === 'sos_events' || type === 'cancel') {
    const image = photo ? await thumbnail(photo) : null
    await updateLocal((s) => localChange(s, type, data, image))
  }
  set({ queue: await pending(owner) })
  if (navigator.onLine) await retry()
  const left = (await pending(owner)).find((x) => x.key === record.key)
  if (!left) {
    if (type !== 'report') return 'posted'
    const report = get().reports.find((row) => row.id === data.id)
    if (report?.status === 'review' || (!report && photo)) return 'reportQueuedForReview'
    return 'reportAccepted'
  }
  if (left.failed) throw Error(left.failed)
  navigator.serviceWorker?.ready.then((sw) => sw.sync?.register('trail-outbox')).catch(() => {})
  return 'pending'
}
