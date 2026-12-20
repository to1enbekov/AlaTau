import { tracks, onTrack } from './tracks'
const names = ['Нур', 'Алия', 'Тимур', 'Дана']
const ids = ['me', 'alia', 'timur', 'dana']
export const scenes = ['walking', 'behind', 'rockfall', 'verified', 'alarmDemo', 'notified', 'completed']
const time = (base, seconds) => new Date(base + 1000 * seconds).toISOString()
export function demoStart(base) {
  const day = new Date(base + 5 * 3600000).toISOString().slice(0, 10)
  return Date.parse(day + 'T08:00:00+05:00')
}
export function setup(base) {
  const start = demoStart(base)
  const group = {
    id: 'hike',
    leader: 'me',
    track: 'furmanov',
    title: tracks[0].title,
    threshold: 300,
    starts_at: time(start, 0),
    simulated: true,
    deadline: time(start, 30000),
    buffer_minutes: 15,
  }
  const memberNames =
    typeof document !== 'undefined' && document.documentElement.lang === 'en'
      ? ['Nur', 'Aliya', 'Timur', 'Dana']
      : names
  const members = memberNames.map((name, i) => ({
    name,
    user_id: ids[i],
    experience: i % 3,
    gear: ['drink', 'aid', 'coat', 'lightKit'].slice(0, 4 - (i % 2)),
  }))
  const points = [0.27, 0.52, 1].map((p, i) => ({
    id: 'pt' + i,
    title: ['firstBreak', 'middlePin', 'finishPin'][i],
    ...onTrack(tracks[0], p),
  }))
  return {
    selected: 'hike',
    groups: [group],
    members,
    points,
    messages: [],
    checks: [],
    reports: [],
    alerts: [],
    sos: [],
    profile: { score: 78, experience: 2 },
    history: tracks.slice(1, 3).map((track, i) => ({
      track: track.id,
      id: 'past' + i,
      returned_at: time(base, -86400 * (7 + i * 5)),
    })),
    trackId: 'furmanov',
    queue: [],
    sharing: false,
    role: false,
    gps: null,
    stage: 0,
  }
}
export function frame(t, base, previous) {
  const stage = Math.min(6, Math.floor(t / 10))
  const start = demoStart(base)
  // One minute of playback represents the outing from 08:00 to 15:30 in Almaty.
  const simulated = (seconds) => time(start, seconds * 450)
  const positions = ids.map((user_id, i) => {
    const lead = 0.19 + Math.min(t, 40) * 0.013
    const progress =
      i === 3 ? Math.min(lead - 0.018, 0.189 + Math.max(0, Math.min(40, t) - 10) * 0.012) : lead - i * 0.004
    return {
      progress,
      user_id,
      ...onTrack(tracks[0], progress),
      battery: 91 - i * 9,
      accuracy: 7,
      heading: 100 + i * 7,
      updated_at: simulated(t),
    }
  })
  const update = {
    demoTime: start + t * 450000,
    positions: stage === 6 ? [] : positions,
    gps: stage === 6 ? null : positions[0],
    stage,
  }
  const event = {
    id: 'stone',
    user_id: 'timur',
    ...onTrack(tracks[0], 0.57),
    kind: 'rockfall',
    severity: 3,
    note: 'demoRocks',
    description: '',
    status: 'new',
    created_at: simulated(20),
    expires_at: time(start, 2 * 86400 + 9000),
    trust: 58,
  }
  if (stage >= 2 && previous.stage < 2) update.reports = [event, ...previous.reports]
  if (stage >= 3 && previous.stage < 3)
    update.reports = (update.reports || previous.reports).map((r) =>
      r.id === 'stone' && !r.moderated
        ? {
            ...r,
            status: 'confirmed',
            votes: [
              { trust: 50, present: true },
              { trust: 70, present: true },
            ],
            confirmed_at: simulated(30),
          }
        : r,
    )
  if (stage >= 4 && previous.stage < 4)
    update.sos = [
      ...previous.sos,
      { ...positions[3], kind: 'injury', id: 'training', group_id: 'hike', created_at: simulated(40) },
    ]
  if (stage === 6) {
    update.sos = []
    update.groups = previous.groups.map((g) => ({ ...g, returned_at: simulated(60) }))
  }
  if (stage !== previous.stage) {
    const messages = [...previous.messages]
    for (let i = previous.stage + 1; i <= stage; i++)
      messages.push({
        id: 'step' + i,
        system: true,
        event: scenes[i],
        created_at: simulated(i * 10),
      })
    update.messages = messages
  }
  const checks = [...previous.checks]
  for (const [i, p] of previous.points.entries())
    for (const m of positions) {
      if (
        t >= [10, 30, 59][i] &&
        !(m.user_id === 'dana' && stage >= 1 && stage < 5) &&
        !checks.some((c) => c.user_id === m.user_id && c.checkpoint_id === p.id)
      )
        checks.push({ user_id: m.user_id, checkpoint_id: p.id })
    }
  if (checks.length !== previous.checks.length) update.checks = checks
  return update
}
