import { Segments } from './Widgets'
import { dateTime, measure, day as shortDay } from '../trail/format'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useTrail, remote, unwrap, attempt, now, set, demoMode } from './state'
import { refresh } from './refresh'
import { activeGroup } from './separation'
import { byId, onTrack } from './tracks'
import { label, active } from './hazards'
import { Photo } from './Reports'
import { dd } from './coordinates'
import { adminExamples, examples } from './examples'
import Topo from './Topo'
import './map.css'
function Chart({ name, values }) {
  const high = Math.max(1, ...Object.values(values))
  return (
    <article className="panel stack">
      <h3>{name}</h3>
      {Object.entries(values).map(([key, value]) => (
        <div key={key}>
          <div className="row spread">
            <span>{key}</span>
            <b>{value}</b>
          </div>
          <div className="mt-1 h-2 rounded-full bg-primary" style={{ width: (value / high) * 100 + '%' }} />
        </div>
      ))}
    </article>
  )
}
export default function Admin() {
  const s = useTrail(),
    { t } = useTranslation(),
    [queue, choose] = useState('queueTitle'),
    [selected, select] = useState(null),
    [date] = useState(() => Date.now())
  if (!s.role && !s.demo)
    return (
      <main className="page stack">
        <h1>{t('moderator')}</h1>
        <p>{t('access')}</p>
        <button className="btn primary" onClick={() => demoMode(true, '/admin')}>
          {t('demo')}
        </button>
      </main>
    )
  const sample = adminExamples(date)
  const groups = (s.demo ? sample.groups : s.allGroups || s.groups).filter((g) => activeGroup(g))
  const track = byId(selected || groups[0]?.track || s.trackId)
  const reports = s.demo
      ? [...s.reports.filter((p) => !p.example), ...(s.moderation || examples(date))]
      : s.reports,
    alarms = (s.demo && !s.sos.length ? sample.sos : s.sos).filter((r) => !r.cancelled_at)
  const pins = [
    ...groups
      .filter((g) => g.track === track.id)
      .slice(0, 1)
      .map((g) => ({ ...onTrack(track, 1), label: '▲ ' + (groups.indexOf(g) + 1) })),
    ...alarms.filter((x) => x.lat != null).map((p) => ({ lat: p.lat, lon: p.lon, label: 'SOS' })),
  ]
  const bucket = (p) =>
    Date.parse(p.expires_at) <= date
      ? 'closedQueue'
      : p.status === 'review'
        ? 'queueTitle'
        : active(p, date)
          ? 'activeQueue'
          : 'closedQueue'
  const visible = reports.filter((p) => bucket(p) === queue)
  const verified = reports.filter((p) => p.confirmed_at)
  const mean =
    verified.reduce((n, p) => n + (Date.parse(p.confirmed_at) - Date.parse(p.created_at)), 0) /
    verified.length
  const days = {},
    types = {}
  const day = (time) => shortDay(time)
  for (let i = 6; i >= 0; i--) days[day(date - i * 86400000)] = 0
  for (const p of reports) {
    const key = t(label(p.kind))
    types[key] = (types[key] || 0) + 1
    const d = day(p.created_at)
    if (d in days) days[d]++
  }
  async function moderate(rid, verdict) {
    if (remote()) {
      await unwrap(remote().rpc('moderate', { rid, verdict }))
      await refresh()
    } else
      set({
        [rid.startsWith('sample-') ? 'moderation' : 'reports']: reports
          .filter((p) => !!p.example === rid.startsWith('sample-'))
          .map((p) =>
            p.id === rid
              ? {
                  ...p,
                  status: verdict,
                  moderated: true,
                  confirmed_at: verdict === 'confirmed' ? now() : null,
                }
              : p,
          ),
      })
  }
  async function broadcast(e) {
    e.preventDefault()
    const form = e.target
    const row = {
      message: form.message.value.trim(),
      expires_at: new Date(Date.now() + form.hours.value * 3600000).toISOString(),
    }
    if (remote()) {
      await unwrap(remote().from('official_alerts').insert(row))
      await refresh()
    } else set({ alerts: [...s.alerts, { ...row, id: crypto.randomUUID() }] })
    form.reset()
  }
  return (
    <main className="page stack">
      <h1>{t('moderator')}</h1>
      {s.demo && <p>{t('demoOnly')}</p>}
      <section className="panel stack">
        <h2>
          {t('activeHikes')} · {groups.length}
        </h2>
        <small>{t('trailOnly')}</small>
        <div className="chips">
          {groups.map((g) => (
            <button key={g.id} className="btn" onClick={() => select(g.track)}>
              {groups.indexOf(g) + 1} · {g.title}
            </button>
          ))}
        </div>
        <div style={{ height: 280, overflow: 'hidden', borderRadius: 18 }}>
          <Topo
            track={track}
            layers={{ heat: true, hazards: true, routes: true }}
            pins={pins}
            reports={reports.filter((p) => active(p))}
            onReport={(p) => {
              choose(bucket(p))
              requestAnimationFrame(() => document.getElementById(p.id)?.scrollIntoView())
            }}
          />
        </div>
        {alarms.map((e) => (
          <b key={e.id} className="danger">
            SOS · {t(e.kind)} · {e.lat != null ? dd(e) : t('noGPS')}
          </b>
        ))}
      </section>
      <form className="panel stack" onSubmit={(e) => attempt(() => broadcast(e))}>
        <h2>{t('broadcast')}</h2>
        <textarea name="message" required maxLength="300" aria-label={t('message')} />
        <label>
          {t('duration')} <input type="number" name="hours" defaultValue="6" min="1" max="72" required />
        </label>
        <button className="btn primary">{t('send')}</button>
      </form>
      <Segments
        title={t('moderator')}
        value={queue}
        onChange={choose}
        items={['queueTitle', 'activeQueue', 'closedQueue'].map((k) => [k, t(k)])}
      />
      <h2>
        {t(queue)} · {visible.length}
      </h2>
      {visible.map((p) => (
        <article key={p.id} id={p.id} className="panel stack">
          <b>
            {t(label(p.kind))} · {t(queue === 'closedQueue' ? 'closedQueue' : p.status)}
          </b>
          <small>
            {dd(p)} · {dateTime(p.created_at)}
          </small>
          <p>{p.note ? t(p.note) : p.description}</p>
          <Photo photo={p.photo} />
          {p.review_hint && (
            <small>
              {t('reviewHint')} · {p.review_hint}
            </small>
          )}
          {queue !== 'closedQueue' && (
            <div className="row">
              {['confirmed', 'hidden'].map((k) => (
                <button className="btn grow" key={k} onClick={() => attempt(() => moderate(p.id, k))}>
                  {t(k === 'hidden' ? 'hide' : 'approve')}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
      <h2>
        {t('stats')} · {reports.length}
      </h2>
      <p>
        {t('activeUsers')} · {s.demo ? new Set(reports.map((r) => r.user_id)).size : (s.authors ?? '—')}
      </p>
      <p>
        {t('confirmTime')} · {isFinite(mean) ? measure(Math.round(mean / 60000), 'min') : '—'}
      </p>
      <Chart name={t('byType')} values={types} />
      <Chart name={t('byDay')} values={days} />
    </main>
  )
}
