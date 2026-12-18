import { warnings } from './separation'
export function people(s) {
  const issues = warnings(s)
  return s.positions.map((p, i) => {
    const sos = s.sos.some((a) => a.user_id === p.user_id && !a.cancelled_at)
    const behind = issues.some((a) => a.user_id === p.user_id)
    return {
      ...p,
      index: i + 1,
      label: s.members.find((m) => m.user_id === p.user_id)?.name || '•',
      status: sos ? 'alarm' : behind ? 'lag' : 'ok',
      focused: sos || behind,
    }
  })
}
export function cluster(items, project, radius = 40) {
  const groups = []
  for (const p of items) {
    const [x, y] = project(p)
    const group = groups.find(
      (g) =>
        Math.hypot(g.x - x, g.y - y) < radius &&
        ((p.kind && g.kind) || (p.index && g.index && !!p.focused === !!g.focused)),
    )
    if (group) {
      const names = group.names + ', ' + (p.label || '')
      const count = group.count + 1
      if (p.status === 'alarm' || (p.focused && !group.focused) || p.severity > group.severity)
        Object.assign(group, p, { x, y })
      Object.assign(group, { count, names })
    } else groups.push({ ...p, x, y, count: 1, names: p.label })
  }
  return groups
}
