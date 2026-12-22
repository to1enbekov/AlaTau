import { updateLocal } from './local'
import { byId, onTrack } from './tracks'
import { uid, get, set, remote, unwrap, now, selectTrack } from './state'
import { refresh } from './refresh'
import { current } from './separation'
export { current, warnings, activeGroup } from './separation'
import i18n from '../i18n'
export const gear = ['aid', 'drink', 'coat', 'lightKit', 'power']
export async function changeGroup(id) {
  if (!id) return
  set({
    selected: id,
    positions: [],
    members: [],
    checks: [],
    messages: [],
    points: [],
    invite: null,
    watch: null,
    sharing: false,
  })
  await refresh()
  const g = current(get())
  if (g) selectTrack(g.track)
}
export async function createHike(data) {
  const db = remote(),
    s = get()
  if (
    !data.display_name.trim() ||
    !data.title.trim() ||
    Date.parse(data.deadline) <= Math.max(Date.now(), Date.parse(data.starts))
  )
    throw Error(i18n.t('returnTime'))
  if (db) {
    if (!s.userId) throw Error(i18n.t('authRequired'))
    return changeGroup(await unwrap(db.rpc('start_hike', data)))
  }
  const id = crypto.randomUUID()
  const group = {
    id,
    title: data.title,
    track: data.track,
    starts_at: data.starts,
    deadline: data.deadline,
    threshold: data.threshold,
    buffer_minutes: data.buffer,
    leader: uid(),
  }
  const points = [0.5, 1].map((n) => ({
    id: crypto.randomUUID(),
    title: n === 1 ? 'Финиш' : '½',
    group_id: id,
    ...onTrack(byId(data.track), n),
  }))
  await updateLocal((state) => ({
    selected: id,
    groups: [group, ...state.groups],
    members: [{ user_id: uid(), name: data.display_name, gear: [] }],
    points,
    checks: [],
    positions: [],
    messages: [],
    sharing: false,
  }))
  selectTrack(data.track)
}
export async function updateGroup(table, values) {
  const g = current(get()),
    db = remote()
  if (db) {
    let q = db.from(table).update(values)
    q = table === 'groups' ? q.eq('id', g.id) : q.eq('group_id', g.id).eq('user_id', uid())
    await unwrap(q.select().single())
    await refresh()
  } else {
    await updateLocal((state) => {
      if (table !== 'groups')
        return { members: state.members.map((m) => (m.user_id === uid() ? { ...m, ...values } : m)) }
      const groups = state.groups.map((h) => (h.id === g.id ? { ...h, ...values } : h))
      return values.returned_at
        ? {
            groups,
            sharing: false,
            positions: [],
            messages: [],
            members: [],
            points: [],
            checks: [],
            selected: null,
          }
        : { groups }
    })
  }
}
// Leaving and removing go through the database: it refuses for the leader and during an active SOS.
export async function removeMember(gid, member) {
  try {
    await unwrap(remote().rpc('remove_member', { gid, member }))
  } catch (e) {
    throw /SOS/.test(e.message) ? Error(i18n.t('sosFirst')) : e
  }
  if (member === uid()) set({ selected: null, sharing: false })
  await refresh()
}
export function locationRow(g, gps, battery) {
  return {
    group_id: g.id,
    user_id: uid(),
    lon: gps.lon,
    lat: gps.lat,
    accuracy: gps.accuracy,
    heading: gps.heading,
    battery,
    updated_at: now(),
  }
}
