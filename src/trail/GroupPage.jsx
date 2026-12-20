import { LeaderBoard } from './Community'
import { Picker, Stepper } from './Widgets'
import { people } from './pins'
import { Avatar } from './Markers'
import { BatteryMedium, ArrowUp } from 'lucide-react'
import { distance } from './geo'
import Topo from './Topo'
import './map.css'
import { ago, dateTime, measure, lengthLabel } from '../trail/format'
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
        {remote() && !s.userId && (
          <section className="panel stack">
            <UsersRound size={36} />
            <p>{t('groupGuest')}</p>
            <Setup token={token} />
            <button className="btn" onClick={() => demoMode(true, '/app/group')}>
              {t('seeDemo')}
            </button>
          </section>
        )}
        <Link to="/trips" className="btn primary">
          {t('findPeople')}
        </Link>
        {!remote() && !token && (
          <button className="btn tint" onClick={() => demoMode(true, '/app/group')}>
            <UsersRound />
            {t('sampleHike')} · {t('example')}
          </button>
        )}
        {(!remote() || s.userId) && (
          <Setup
            token={token}
            done={() => {
              query({})
              show('')
            }}
          />
        )}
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
        <Picker
          title={t('group')}
          value={g.id}
          onChange={(v) => attempt(() => changeGroup(v))}
          items={s.groups.filter((h) => !h.returned_at).map((h) => [h.id, h.title])}
        />
      )}
      <div className="groupMap">
        <Topo
          track={byId(g.track)}
          layers={{ routes: true, hazards: true }}
          pins={people(s)}
          reports={s.reports.filter((p) => p.id === 'stone')}
        />
      </div>
      <div className="panel stack">
        {g.title !== byId(g.track).title && <h2>{byId(g.track).title}</h2>}
        <small>
          {t('start')} · {dateTime(g.starts_at)}
        </small>
        <b>
          {t('returnTime')} · {dateTime(g.deadline)} (+{measure(g.buffer_minutes, 'min')})
        </b>
        {!s.demo && new Date(g.deadline) < new Date() && <p className="danger">{t('late')}</p>}
        {!remote() && <small>{t(s.demo ? 'demoOnly' : 'guest')}</small>}
        <div className="row">
          {leader && !s.demo && (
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
        {s.members.map((m, i) => {
          const p = s.positions.find((x) => x.user_id === m.user_id),
            issue = issues.find((x) => x.user_id === m.user_id),
            lead = s.positions.find((x) => x.user_id === g.leader),
            alarm = s.sos.some((x) => x.user_id === m.user_id && !x.cancelled_at)
          return (
            <div className="member" data-position={p ? 'known' : 'waiting'} key={m.user_id}>
              <Avatar index={i + 1} name={m.name} status={alarm ? 'alarm' : issue ? 'lag' : 'ok'} />
              <div className="grow">
                <div className="row spread">
                  <b>{m.name}</b>
                  <span className={'statTag ' + (alarm || issue ? 'warn' : '')}>
                    {alarm
                      ? 'SOS'
                      : issue
                        ? t(issue.why === 'split' ? 'tooFar' : issue.why) + ' ' + lengthLabel(issue.meters)
                        : m.user_id === g.leader
                          ? t('lead')
                          : p && lead
                            ? t('together')
                            : t('noGPS')}
                  </span>
                </div>
                {p && (
                  <small className="row">
                    {t('linkFresh')} {ago(p.updated_at, s.demo ? s.demoTime : undefined)}{' '}
                    {p.battery != null && (
                      <>
                        <BatteryMedium size={18} />
                        {p.battery}%
                      </>
                    )}
                    {p.heading != null && (
                      <ArrowUp size={15} style={{ transform: 'rotate(' + p.heading + 'deg)' }} />
                    )}
                  </small>
                )}
                {lead && p && m.user_id !== g.leader && (
                  <small>
                    {t('leaderDistance')} · {lengthLabel(distance(lead, p))}
                  </small>
                )}
              </div>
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
          <Stepper
            key={g.id}
            title={t('threshold')}
            initial={g.threshold}
            onChange={(threshold) => attempt(() => updateGroup('groups', { threshold }))}
          />
        )}
      </section>
      <section className="panel stack">
        <h2>{t('checks')}</h2>
        <div className="checkRail">
          {[...s.points]
            .sort((a, b) => Number(a.title === 'Финиш') - Number(b.title === 'Финиш'))
            .map((p, i) => {
              const title = s.demo
                ? t(p.title)
                : p.title === 'Финиш'
                  ? t('finishPin')
                  : p.title === '½'
                    ? t('middlePin')
                    : p.title
              const list = s.checks.filter((c) => c.checkpoint_id === p.id)
              return (
                <div key={p.id}>
                  <button
                    className={'btn w-full ' + (list.length ? 'passed' : '')}
                    disabled={!activeGroup(g) || list.some((c) => c.user_id === uid())}
                    onClick={() =>
                      attempt(() =>
                        submit('checkins', { group_id: g.id, id: crypto.randomUUID(), checkpoint_id: p.id }),
                      )
                    }
                  >
                    <span className="row spread w-full">
                      <span>
                        {t('pointNumber', { n: i + 1 })} · {title}
                      </span>
                      {list.some((c) => c.user_id === uid()) && <Check size={17} />}
                    </span>
                    <span>{t('progressOf', { done: list.length, total: s.members.length })}</span>
                    <progress aria-label={title} value={list.length} max={s.members.length || 1} />
                  </button>
                  <small>
                    {list.map((c) => s.members.find((m) => m.user_id === c.user_id)?.name).join(', ')}
                  </small>
                </div>
              )
            })}
        </div>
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
      {leader && <LeaderBoard g={g} />}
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
