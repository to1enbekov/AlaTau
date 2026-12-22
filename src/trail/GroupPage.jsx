import { LeaderBoard } from './Community'
import { Members, Checkpoints } from './Members'
import { Picker } from './Widgets'
import { List, Row } from '../ui/List'
import { people } from './pins'
import Topo from './Topo'
import './map.css'
import { dateTime, measure } from './format'
import { Setup, Chat, HikeSheet } from './HikeForms'
import WatchSheet from './WatchSheet'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { UsersRound, MapPin, FileText, HeartHandshake, Link2 } from 'lucide-react'
import { useTrail, uid, attempt, now, demoMode, remote, notify } from './state'
import { changeGroup, current, gear, updateGroup, removeMember } from './groups'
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
            <span className="rowIcon green bigIcon">
              <UsersRound size={28} />
            </span>
            <p>{t('groupGuest')}</p>
            <Setup token={token} />
            <button className="btn" onClick={() => demoMode(true, '/app/group')}>
              {t('seeDemo')}
            </button>
          </section>
        )}
        <Link to="/trips" className={'btn ' + (remote() && !s.userId ? '' : 'tint')}>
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
      </div>
      <List>
        {leader && !s.demo && (
          <Row icon={Link2} tone="green" title={t('invite')} onClick={() => show('invite')} />
        )}
        {(remote() || s.demo) && (
          <Row icon={HeartHandshake} tone="red" title={t('watchLink')} onClick={() => show('watch')} />
        )}
        <Row icon={FileText} tone="blue" title={t('card')} onClick={() => show('card')} />
      </List>
      <Members g={g} leader={leader} />
      <Checkpoints g={g} />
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
      {remote() && !leader && (
        <button
          className="btn danger"
          onClick={() => {
            if (confirm(t('leaveGroup') + '?'))
              attempt(async () => {
                await removeMember(g.id, uid())
                notify(t('leftGroup'))
              })
          }}
        >
          {t('leaveGroup')}
        </button>
      )}
      {sheet === 'watch' && <WatchSheet g={g} close={() => show('')} />}
      {['invite', 'card'].includes(sheet) && <HikeSheet g={g} mode={sheet} close={() => show('')} />}
    </main>
  )
}
