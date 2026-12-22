import { get, set, remote, unwrap, now } from './state'
import { trainingRows } from './examples'
let generation = 0
let cachedTraining
async function training(db) {
  cachedTraining ??= unwrap(db.from('training_reports').select('*').order('track'))
    .then((rows) => trainingRows(rows))
    .catch(() => {
      cachedTraining = null
      return []
    })
  return cachedTraining
}
export async function refresh() {
  const db = remote(),
    s = get()
  if (!db || !navigator.onLine) return
  const id = ++generation,
    values = {}
  const current = () => id === generation && !get().demo && get().userId === s.userId
  const query = async (key, table, apply = (q) => q) => {
    values[key] = await unwrap(apply(db.from(table).select('*')))
  }
  async function reports() {
    const rows = await unwrap(
      db.from('hazard_reports').select('*,mine').order('created_at', { ascending: false }).limit(300),
    )
    if (!s.userId) rows.push(...(await training(db)))
    if (current()) set({ reports: rows })
  }
  await Promise.all([
    query('listings', 'hike_listings', (q) => q.order('starts_at').limit(80)),
    query('returns', 'hike_returns', (q) => q.order('returned_at', { ascending: false }).limit(12)),
    reports(),
    query('alerts', 'official_alerts', (q) => q.gt('expires_at', now())),
  ])
  if (s.userId) {
    await Promise.all([
      query('requests', 'hike_requests'),
      query('mods', 'moderators'),
      query('groups', 'groups', (q) => q.order('starts_at', { ascending: false })),
      query('contacts', 'emergency_contacts'),
      query('prefs', 'hiking_preferences'),
      query('scores', 'user_reputation'),
      query('cards', 'medical_info'),
      query('sos', 'sos_events', (q) => q.is('cancelled_at', null)),
    ])
    values.role = !!values.mods.length
    values.profile = { ...values.prefs[0], score: values.scores[0]?.score ?? 50 }
    values.medical = values.cards.find((x) => x.user_id === s.userId) || {}
    if (values.role) {
      values.authors = await unwrap(db.rpc('active_authors'))
      values.allGroups = values.groups
      const ids = await unwrap(db.from('group_members').select('group_id').eq('user_id', s.userId))
      values.groups = values.groups.filter((g) => ids.some((i) => i.group_id === g.id))
    }
    const open = values.groups.filter((g) => !g.returned_at)
    const group = open.find((g) => g.id === s.selected) || open[0]
    Object.assign(values, {
      selected: group?.id,
      members: [],
      positions: [],
      messages: [],
      points: [],
      checks: [],
      invite: null,
      watch: null,
    })
    if (group) {
      const q = (x) => x.eq('group_id', group.id)
      await Promise.all([
        query('members', 'group_members', q),
        query('positions', 'live_locations', q),
        query('messages', 'group_messages', (x) => q(x).order('created_at', { ascending: false }).limit(80)),
        query('points', 'group_checkpoints', q),
        query('checks', 'checkins', q),
        query('invites', 'group_invites', q),
        query('watches', 'hike_watch', q),
      ])
      values.invite = values.invites[0]?.token
      values.watch = values.watches[0]?.token || null
      values.messages.reverse()
    } else values.sharing = false
  }
  if (current()) set({ ...values, updated: now() })
}
export function invalidate() {
  generation++
}
