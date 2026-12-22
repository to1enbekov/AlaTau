import { clock } from '../trail/format'
import { useEffect } from 'react'
import { set, useTrail, get, remote, resetSession } from './state'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { current, activeGroup } from './separation'
import { retry } from './dispatch'
import { pending, saveSnapshot, loadSnapshot, packageFor } from './outbox'
import { uid } from './state'
import { refresh, invalidate } from './refresh'
export default function Sync() {
  const { user } = useAuth(),
    s = useTrail(),
    { t } = useTranslation()
  useEffect(() => {
    if (get().demo) return
    resetSession(user?.id)
    const owner = uid()
    Promise.all([loadSnapshot(owner), packageFor(owner + ':' + get().trackId), pending(owner)]).then(
      ([old, pack, queue]) => {
        if (owner !== uid() || get().demo) return
        if (old && (!remote() || !navigator.onLine))
          set(
            remote()
              ? old
              : {
                  ...old,
                  reports: [
                    ...(old.reports || []).filter((r) => !r.example),
                    ...get().reports.filter((r) => r.example),
                  ],
                },
          )
        if (pack && !navigator.onLine) set({ reports: pack.reports })
        if (queue.length)
          set({
            queue,
            sos: queue.filter((r) => r.type === 'sos_events').map((r) => ({ ...r.data, user_id: owner })),
          })
        retry().catch(() => {})
      },
    )
    const update = () => refresh().catch(() => set({ updated: null }))
    const db = remote()
    update()
    const timer = setInterval(update, 60000)
    const flush = () => retry().catch(() => {})
    const resend = () => retry(true).catch(() => {})
    // One SOS or check-in touches several tables. Read once after the burst.
    let burst
    const soon = () => {
      clearTimeout(burst)
      burst = setTimeout(update, 300)
    }
    const pulse = setInterval(() => {
      flush()
      const v = get(),
        active = activeGroup(current(v))
      const positions = v.positions.filter((p) => active && Date.now() - Date.parse(p.updated_at) < 900000)
      if (positions.length !== v.positions.length) set({ positions })
      if (!active || !navigator.onLine || !v.updated || Date.now() - Date.parse(v.updated) > 90000) {
        if (v.cards?.some((c) => c.user_id !== owner))
          set({ cards: v.cards.filter((c) => c.user_id === owner) })
      }
    }, 15000)
    window.addEventListener('online', resend)
    navigator.serviceWorker?.addEventListener('message', resend)
    let channel
    if (db) {
      channel = db.channel('safety')
      for (const table of [
        'hike_listings',
        'hike_returns',
        'hike_requests',
        'hazard_reports',
        'official_alerts',
        'groups',
        'group_members',
        'live_locations',
        'group_messages',
        'group_checkpoints',
        'checkins',
        'sos_events',
      ])
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon)
      channel.subscribe((status) => {
        if (channel && get().userId === user?.id) {
          set({ realtime: status === 'SUBSCRIBED' })
          if (status === 'SUBSCRIBED') update()
        }
      })
    }
    return () => {
      invalidate()
      clearTimeout(burst)
      clearInterval(timer)
      clearInterval(pulse)
      window.removeEventListener('online', resend)
      navigator.serviceWorker?.removeEventListener('message', resend)
      if (channel) {
        const old = channel
        channel = null
        db.removeChannel(old)
      }
    }
  }, [user?.id])
  useEffect(() => {
    const sync = () => {
      set({ network: navigator.onLine })
      if (navigator.onLine) refresh().catch(() => {})
    }
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  useEffect(() => {
    if (!remote() || !s.userId || s.userId !== user?.id || !s.updated) return
    const value = { groups: s.groups, selected: s.selected, points: s.points, updated: s.updated }
    saveSnapshot(s.userId, value).catch(() => {})
  }, [s.groups, s.selected, s.points, s.updated, s.userId, user?.id])
  return (
    <>
      {s.toast && (
        <div role="status" className="flash">
          {s.toast}
        </div>
      )}
      {(!s.network || s.queue.length > 0) && (
        <div className="sync glass">
          {!s.network ? t('offline') : ''}{' '}
          {s.queue.length > 0 &&
            t(s.queue.some((q) => q.failed) ? 'failed' : 'pending') + ' ' + s.queue.length}{' '}
          {s.updated && clock(s.updated)}
        </div>
      )}
    </>
  )
}
