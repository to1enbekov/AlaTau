import { distance, trailDistance } from './geo'
import { byId } from './tracks'
export function activeGroup(g, time = Date.now()) {
  return (
    !!g &&
    !g.returned_at &&
    (g.simulated === true || (Date.parse(g.starts_at) <= time && time < Date.parse(g.deadline) + 43200000))
  )
}
export function current(s) {
  return s.groups.find((g) => g.id === s.selected && !g.returned_at) || s.groups.find((g) => !g.returned_at)
}
export function warnings(s) {
  const g = current(s)
  if (!activeGroup(g)) return []
  const leader = s.positions.find((p) => p.user_id === g.leader)
  return s.positions.flatMap((p) => {
    const delta = leader ? distance(leader, p) : 0,
      off = trailDistance(p, byId(g.track).line)
    const why = delta > g.threshold ? 'split' : off > 150 ? 'offTrail' : null
    return why
      ? [
          {
            ...p,
            why,
            meters: Math.round(why === 'split' ? delta : off),
            name: s.members.find((m) => m.user_id === p.user_id)?.name,
          },
        ]
      : []
  })
}
