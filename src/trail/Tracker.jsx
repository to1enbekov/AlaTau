import { lengthLabel } from '../trail/format'
import { native, watchAndroid, nativeAlert, deadlines } from './native'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { uid, locate, remote, unwrap, useTrail, set, get, notify } from './state'
import { current, activeGroup, warnings, locationRow } from './groups'
import { distance } from './geo'
import { submit } from './dispatch'
export default function Tracker() {
  const s = useTrail(),
    { t } = useTranslation(),
    g = current(s)
  const id = g?.id,
    enabled = s.sharing && !s.demo && activeGroup(g)
  useEffect(() => {
    if (!enabled) return
    let stop = false,
      timer,
      previous
    async function tick(fix) {
      let delay = 30000
      try {
        const battery = await navigator.getBattery?.().catch(() => null)
        const gps = fix || (await locate())
        const group = current(get())
        if (stop || group?.id !== id || !get().sharing || !activeGroup(group)) return
        const row = locationRow(group, gps, battery ? Math.round(battery.level * 100) : null)
        if (remote()) await unwrap(remote().from('live_locations').upsert(row))
        else set({ positions: [row] })
        if (stop || !get().sharing) {
          if (remote() && get().userId === row.user_id)
            await remote().from('live_locations').delete().eq('group_id', id).eq('user_id', row.user_id)
          return
        }
        for (const point of get().points)
          if (
            gps.accuracy < 40 &&
            distance(point, gps) < 50 &&
            !get().checks.some((c) => c.checkpoint_id === point.id && c.user_id === uid())
          )
            await submit('checkins', { id: crypto.randomUUID(), group_id: id, checkpoint_id: point.id })
        delay = Math.max(
          Number(localStorage.getItem('gpsInterval') || 15) * 1000,
          battery?.level < 0.2 ? 120000 : previous && distance(previous, gps) < 20 ? 60000 : 15000,
        )
        previous = gps
      } catch (e) {
        if (!stop) notify(e.message)
      }
      if (!stop && !native) timer = setTimeout(tick, delay)
    }
    let unwatch
    if (native)
      watchAndroid(tick, (e) => {
        notify(e.message)
        set({ sharing: false })
      })
        .then((remove) => {
          if (stop) remove()
          else unwatch = remove
        })
        .catch((e) => {
          notify(e.message)
          set({ sharing: false })
        })
    else tick()
    return () => {
      stop = true
      clearTimeout(timer)
      unwatch?.()
    }
  }, [id, enabled])
  const synced = !!s.updated
  const plan = JSON.stringify(
    s.groups.map(({ title, returned_at, deadline }) => ({ title, returned_at, deadline })),
  )
  useEffect(() => {
    if (!native || s.demo || (!synced && remote())) return
    const sync = () => deadlines(JSON.parse(plan))?.catch(() => {})
    sync()
    window.addEventListener('reminders', sync)
    return () => window.removeEventListener('reminders', sync)
  }, [plan, s.demo, synced])
  const issue = warnings(s).find((p) => g.leader === uid() || p.user_id === uid())
  const last = s.messages.at(-1)
  const emergency = s.sos.find((x) => !x.cancelled_at)
  const text = emergency
    ? 'SOS · ' + t(emergency.kind)
    : issue
      ? issue.name + ' · ' + t(issue.why) + ' · ' + lengthLabel(issue.meters)
      : last?.rally
        ? last.body
        : null
  useEffect(() => {
    if (!s.demo && text) nativeAlert(text).catch(() => {})
  }, [text, s.demo])
  return text && !s.demo ? (
    <Link className="notice" to={emergency ? '/app/sos' : '/app/group'}>
      {text}
    </Link>
  ) : null
}
