import { clock, dateTime, measure, lengthLabel } from '../trail/format'
import { Setup, Chat, HikeSheet } from './HikeForms'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, UsersRound, MapPin, FileText, Link2 } from 'lucide-react'
import { useTrail, set, uid, attempt, now, demoMode, remote, unwrap } from './state'
import { changeGroup, current, gear, updateGroup, warnings, activeGroup } from './groups'
import { submit } from './dispatch'
import { byId } from './tracks'
export default function GroupPage() {
  const { t } = useTranslation(),
    s = useTrail(),
    [params, query] = useSearchParams(),
    [sheet, show] = useState('')
  const g = current(s),
    token = params.get('join'),
    leader = g?.leader === uid(),
    mine = s.members.find((m) => m.user_id === uid()),
    items = mine?.gear || []
  const issues = warnings(s)
  async function toggle() {
    set({ sharing: !s.sharing })
    if (s.sharing) {
      set({ positions: s.positions.filter((p) => p.user_id !== uid()) })
      if (remote())
        await unwrap(remote().from('live_locations').delete().eq('group_id', g.id).eq('user_id', uid()))
    }
  }
  if (!g && s.demo)
    return (
      <main className="page stack">
        <h1>{t('completed')}</h1>
        <p>{t('demoOnly')}</p>
      </main>
    )
  if (!g || token || sheet === 'new')
    return (
      <main className="page stack">
        <h1>{t('group')}</h1>
        {!remote() && !token && (
          <button className="btn tint" onClick={() => demoMode(true, '/app/group')}>
            <UsersRound />
            {t('sampleHike')} · {t('example')}
          </button>
        )}
        <Setup
          token={token}
          done={() => {
            query({})
            show('')
          }}
        />
        {(g || token) && (
          <button
            className="btn"
            onClick={() => {
              query({})
              show('')
            }}
          >
            {t('cancel')}
          </button>
        )}
      </main>
    )
  return (
    <main className="page stack">
      <div className="row spread">
        <h1>{g.title}</h1>
        <Link className="icon" to="/app" aria-label={t('map')}>
          <MapPin />
        </Link>
      </div>
      {s.groups.filter((h) => !h.returned_at).length > 1 && (
        <select
          aria-label={t('group')}
          value={g.id}
          onChange={(e) => attempt(() => changeGroup(e.target.value))}
        >
          {s.groups
            .filter((h) => !h.returned_at)
            .map((h) => (
              <option key={h.id} value={h.id}>
                {h.title}
              </option>
            ))}
        </select>
      )}
      <div className="panel stack">
        {g.title !== byId(g.track).title && <h2>{byId(g.track).title}</h2>}
        <small>
          {t('start')} · {dateTime(g.starts_at)}
        </small>
        <b>
          {t('returnTime')} · {dateTime(g.deadline)} (+{measure(g.buffer_minutes, 'min')})
        </b>
        {new Date(g.deadline) < new Date() && <p className="danger">{t('late')}</p>}
        {!remote() && <small>{t(s.demo ? 'demoOnly' : 'guest')}</small>}
        <div className="row">
          {leader && (
            <button className="btn tint grow" onClick={() => show('invite')}>
              <Link2 />
              {t('invite')}
            </button>
          )}
          <button className="btn grow" onClick={() => show('card')}>
            <FileText />
            {t('card')}
          </button>
        </div>
      </div>
      <section className="panel stack">
        <h2 className="row">
          <UsersRound />
          {t('members')} · {s.members.length}
        </h2>
        {s.members.map((m) => {
          const p = s.positions.find((p) => p.user_id === m.user_id),
            issue = issues.find((i) => i.user_id === m.user_id)
          return (
            <div key={m.user_id}>
              <b>{m.name}</b> {m.user_id === g.leader && <small>{t('lead')}</small>}
              <p className="muted">
                {p
                  ? [
                      clock(p.updated_at),
                      p.battery != null ? p.battery + '%' : '',
                      p.heading != null ? Math.round(p.heading) + '°' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : t('noGPS')}
              </p>
              {issue && (
                <strong className="danger">
                  {t(issue.why === 'split' ? 'tooFar' : issue.why)} {lengthLabel(issue.meters)}
                </strong>
              )}
            </div>
          )
        })}
        {!s.demo && (
          <>
            <label className="row spread toggle">
              {t('shareGPS')}
              <input
                type="checkbox"
                checked={!!s.sharing}
                disabled={!activeGroup(g)}
                onChange={() => attempt(toggle)}
              />
            </label>
            <small>{t('activeGPS')}</small>
          </>
        )}
        {leader && (
          <label>
            {t('threshold')}{' '}
            <input
              type="number"
              min="50"
              max="5000"
              defaultValue={g.threshold}
              onBlur={(e) => {
                if (e.target.validity.valid)
                  attempt(() => updateGroup('groups', { threshold: +e.target.value }))
              }}
            />
          </label>
        )}
      </section>
      <section className="panel stack">
        <h2>{t('checks')}</h2>
        {s.points.map((p) => {
          const list = s.checks.filter((c) => c.checkpoint_id === p.id)
          return (
            <div key={p.id}>
              <button
                className="btn w-full spread"
                disabled={!activeGroup(g) || list.some((c) => c.user_id === uid())}
                onClick={() =>
                  attempt(() =>
                    submit('checkins', { group_id: g.id, id: crypto.randomUUID(), checkpoint_id: p.id }),
                  )
                }
              >
                <Check />
                {p.title === 'Финиш' ? t('finishPin') : p.title} · {list.length}/{s.members.length}
              </button>
              <small>
                {list.map((c) => s.members.find((m) => m.user_id === c.user_id)?.name).join(', ')}
              </small>
            </div>
          )
        })}
      </section>
      <section className="panel stack">
        <h2>
          {t('gear')} · {items.length}/{gear.length}
        </h2>
        {gear.map((k) => (
          <label key={k} className="row toggle">
            <input
              type="checkbox"
              checked={items.includes(k)}
              onChange={() =>
                attempt(() =>
                  updateGroup('group_members', {
                    gear: items.includes(k) ? items.filter((x) => x !== k) : [...items, k],
                  }),
                )
              }
            />
            {t(k)}
          </label>
        ))}
      </section>
      <Chat g={g} leader={leader} />
      {leader && (
        <button
          className="btn primary"
          onClick={() => {
            if (confirm(t('finish') + '?')) attempt(() => updateGroup('groups', { returned_at: now() }))
          }}
        >
          {t('finish')}
        </button>
      )}
      {remote() && (
        <button className="btn" onClick={() => show('new')}>
          {t('newHike')}
        </button>
      )}
      {sheet && <HikeSheet g={g} mode={sheet} close={() => show('')} />}
    </main>
  )
}
