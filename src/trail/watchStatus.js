export const tokenFrom = (hash) =>
  hash.match(/^#([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i)?.[1] || null
// The rehearsal shows the same card from local data. Mirrors trail_private.hike_status.
export function localStatus(s, g, me, time) {
  const mine = s.checks.filter((c) => c.user_id === me)
  const alarm = s.sos.some((x) => x.user_id === me && !x.cancelled_at)
  const late = time > Date.parse(g.deadline) + g.buffer_minutes * 60000
  return {
    title: g.title,
    track: g.track,
    name: s.members.find((m) => m.user_id === me)?.name || '',
    starts_at: g.starts_at,
    deadline: g.deadline,
    returned_at: g.returned_at || null,
    state: alarm
      ? 'sos'
      : g.returned_at
        ? 'returned'
        : time < Date.parse(g.starts_at)
          ? 'planned'
          : late
            ? 'late'
            : 'active',
    passed: mine.length,
    total: s.points.length,
    seen: s.positions.find((p) => p.user_id === me)?.updated_at || null,
  }
}
