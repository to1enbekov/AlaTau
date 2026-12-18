import { get, set, uid, remote } from './state'
import { saveSnapshot } from './outbox'

// A check-in may be followed immediately by a reload. Publish guest changes
// only after IndexedDB commits, and derive each patch from the last committed one.
let writes = Promise.resolve()
export function updateLocal(change) {
  if (get().demo || remote()) {
    set(change(get()))
    return Promise.resolve()
  }
  const run = writes.then(async () => {
    if (uid() !== 'local') throw Error('Session changed')
    const patch = change(get())
    const { groups, selected, points, members, checks, messages, sos, reports, contacts, medical, profile } =
      { ...get(), ...patch }
    await saveSnapshot('local', {
      groups,
      contacts,
      medical,
      profile,
      selected,
      points,
      members,
      checks,
      messages,
      sos,
      reports: reports
        .filter((r) => !r.example)
        .map(({ gpsLon: _x, gpsLat: _y, ...r }) => ({ ...r, photo: null })),
    })
    if (uid() === 'local') set(patch)
  })
  writes = run.catch(() => {})
  return run
}
