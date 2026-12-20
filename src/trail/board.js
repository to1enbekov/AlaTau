import { get, uid, unwrap, remote, now } from './state'
import { updateLocal } from './local'
import { refresh } from './refresh'
import { tracks } from './tracks'
import { wallTime, parseWall } from './format'
export function publicHikes(s, base) {
  const examples = [4, 0, 9, 2].map((n, i) => ({
    group_id: 'open-' + i,
    track: tracks[n].id,
    example: true,
    starts_at: new Date(parseWall(wallTime(base + 86400000 * (i + 1)).slice(0, 10) + 'T08:00')).toISOString(),
  }))
  if (remote()) return [...s.listings, ...examples]
  return [
    ...s.listings.filter((l) => s.groups.some((g) => g.id === l.group_id && !g.returned_at)),
    ...examples,
  ]
}
export async function board(action, gid, detail = '') {
  if (remote()) {
    await unwrap(remote().rpc('board', { action, gid, detail }))
    await refresh()
    return
  }
  await updateLocal((s) => {
    const g = s.groups.find((x) => x.id === gid)
    const ref = { group_id: gid, track: g?.track, starts_at: g?.starts_at }
    if (action === 'list')
      return {
        listings: [ref, ...s.listings],
        requests: s.requests.some((x) => x.group_id === gid)
          ? s.requests
          : [
              {
                id: 'practice-' + gid,
                group_id: gid,
                name: 'Айша',
                experience: 2,
                score: 76,
                status: 'pending',
                example: true,
              },
              ...s.requests,
            ],
      }
    if (action === 'unlist') return { listings: s.listings.filter((l) => l.group_id !== gid) }
    if (action === 'apply')
      return {
        requests: [
          ...s.requests,
          {
            id: crypto.randomUUID(),
            group_id: gid,
            applicant: uid(),
            name: detail,
            score: s.profile.score ?? 50,
            experience: s.profile.experience ?? 1,
            status: 'pending',
          },
        ],
      }
    if (action === 'publish' || action === 'unpublish') {
      const rest = s.returns.filter((x) => x.group_id !== gid)
      return {
        returns:
          action === 'publish'
            ? [{ ...ref, returned_at: g?.returned_at || now(), photo: detail }, ...rest]
            : rest,
      }
    }
    const req = s.requests.find((x) => x.group_id === gid && x.id === detail)
    if (!req || req.status !== 'pending' || g?.leader !== uid()) return {}
    return {
      requests: s.requests.map((x) => (x.id === detail ? { ...x, status: action } : x)),
      members:
        action === 'accepted'
          ? [
              ...s.members,
              { name: req.name, user_id: req.id, experience: req.experience, gear: [], example: true },
            ]
          : s.members,
    }
  })
}
export function statusKey(status) {
  return status === 'accepted' ? 'joined' : status === 'pending' ? 'applied' : 'declined'
}
export const isLeader = (id) => get().groups.some((g) => g.id === id && g.leader === uid())
