import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { UsersRound, Check, ImagePlus } from 'lucide-react'
import { useTrail, attempt, uid, remote, selectTrack } from './state'
import { trailDistance } from './geo'
import { byId, tracks } from './tracks'
import { Photo } from './Reports'
import { board, publicHikes, statusKey, isLeader } from './board'
import { thumbnail } from './photos'
import { active, label } from './hazards'
import { dateTime, ago, measure, wallTime } from './format'
import { Segments } from './Widgets'
export function LeaderBoard({ g }) {
  const s = useTrail(),
    { t } = useTranslation()
  const listed = s.listings.some((x) => x.group_id === g.id)
  const requests = s.requests.filter((x) => x.group_id === g.id && x.status === 'pending')
  return (
    <section className="panel stack">
      <h2>{t('findPeople')}</h2>
      <small>{t('publicInfo')}</small>
      {!remote() && (
        <small>
          {t('example')} · {t('trial')}
        </small>
      )}
      <button className="btn tint" onClick={() => attempt(() => board(listed ? 'unlist' : 'list', g.id))}>
        {t(listed ? 'listed' : 'listHike')}
      </button>
      {requests.map((r) => (
        <div className="stack" key={r.id}>
          <b>
            {r.name} · {t('experience')} {t(['low', 'medium', 'high'][r.experience])}
          </b>
          <small>
            {t('trust')} · {r.score}/100
          </small>
          <div className="row">
            {['accepted', 'declined'].map((v, i) => (
              <button
                key={v}
                className={'btn grow ' + (!i ? 'primary' : '')}
                onClick={() => attempt(() => board(v, g.id, r.id))}
              >
                {t(i ? 'rejectJoin' : 'acceptJoin')}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
export function Board() {
  const s = useTrail(),
    { t } = useTranslation(),
    [base] = useState(() => Date.now()),
    [filter, set] = useState('all')
  const rows = publicHikes(s, base).filter(
    (l) =>
      filter === 'all' ||
      (filter === 'weekend'
        ? [0, 6].includes(new Date(wallTime(Date.parse(l.starts_at)).slice(0, 10)).getUTCDay())
        : s.reports.some((r) => r.track === l.track && r.status === 'confirmed')),
  )
  return (
    <section className="stack">
      <small>{t('publicInfo')}</small>
      <Segments
        title={t('allTrips')}
        value={filter}
        onChange={set}
        items={[
          ['all', t('everyRoute')],
          ['weekend', t('weekend')],
          ['reports', t('confirmed')],
        ]}
      />
      <Link className="btn primary" to="/app/group">
        <UsersRound />
        {t('newHike')}
      </Link>
      {!rows.length && <p>{t('emptyList')}</p>}
      {rows.map((l) => {
        const track = byId(l.track),
          req = s.requests.find((r) => r.group_id === l.group_id && r.applicant === uid())
        return (
          <article className="panel stack" key={l.group_id}>
            <Link to="/app/routes" onClick={() => selectTrack(l.track)}>
              <img className="art mb-3" src={track.image} alt="" />
              <h2>{track.title}</h2>
            </Link>
            <b>
              {dateTime(l.starts_at)} · {measure(track.meters / 1000, 'km')}
            </b>
            {(l.example || !remote()) && (
              <small>
                {t('example')} · {t('trial')}
              </small>
            )}
            {l.example && remote() ? (
              <Link className="btn" to={'/app/routes?track=' + track.id}>
                {t('routes')}
              </Link>
            ) : isLeader(l.group_id) || s.groups.some((g) => g.id === l.group_id) ? (
              <Link className="btn" to="/app/group">
                {t('group')}
              </Link>
            ) : req ? (
              <b className="statTag">
                <Check size={16} />
                {t(statusKey(req.status))}
              </b>
            ) : remote() && !s.userId ? (
              <Link className="btn" to="/app/profile">
                {t('login')}
              </Link>
            ) : (
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault()
                  const name = e.currentTarget.elements.namedItem('applicant').value.trim()
                  if (name) attempt(() => board('apply', l.group_id, name))
                }}
              >
                <input
                  name="applicant"
                  className="grow"
                  aria-label={t('name')}
                  placeholder={t('name')}
                  required
                  maxLength={70}
                  defaultValue={s.profile.name || ''}
                />
                <button className="btn primary">{t('request')}</button>
              </form>
            )}
          </article>
        )
      })}
    </section>
  )
}
export function TrailFeed() {
  const s = useTrail(),
    { t } = useTranslation()
  const rows = [
    ...s.reports.filter((r) => r.status === 'confirmed' && active(r)),
    ...s.returns,
    ...s.history.map((h) => ({ ...h, group_id: h.id, example: true })),
  ]
    .map((r) =>
      r.track || !r.kind
        ? r
        : {
            ...r,
            track: tracks.map((t) => ({ id: t.id, d: trailDistance(r, t.line) })).sort((a, b) => a.d - b.d)[0]
              ?.id,
          },
    )
    .sort((a, b) => Date.parse(b.created_at || b.returned_at) - Date.parse(a.created_at || a.returned_at))
  return (
    <section className="stack" id="feed">
      <h2>{t('feedTitle')}</h2>
      {!rows.length && <p>{t('emptyFeed')}</p>}
      {rows.map((r) => (
        <article className="panel stack" key={r.id || r.group_id}>
          <div className="row spread">
            <b>{r.kind ? t(label(r.kind)) : t('goodReturn')}</b>
            <small>{ago(r.created_at || r.returned_at)}</small>
          </div>
          {r.track && (
            <Link className="muted" to={'/app/routes?track=' + r.track} onClick={() => selectTrack(r.track)}>
              {byId(r.track).title} ↗
            </Link>
          )}
          {r.kind && (
            <Link className="btn tint" to={'/app?track=' + r.track + '&report=' + encodeURIComponent(r.id)}>
              {t('map')} · {r.lat.toFixed(4)}, {r.lon.toFixed(4)} ↗
            </Link>
          )}
          {r.example && <small>{t('example')}</small>}
          {r.description && <p>{r.description}</p>}
          {r.kind ? (
            <Photo photo={r.photo} />
          ) : (
            <img
              className="art"
              loading="lazy"
              src={r.photo || byId(r.track).image}
              alt={byId(r.track).title}
            />
          )}
        </article>
      ))}
    </section>
  )
}
export function Publish({ hike }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [photo, choose] = useState('')
  const published = s.returns.some((r) => r.group_id === hike.id)
  if (hike.leader !== uid()) return null
  return (
    <details className="panel slim">
      <summary className="disclosure font-semibold">
        {t('safePublish')} · {byId(hike.track).title}
      </summary>
      <div className="stack mt-2">
        <small>{t(remote() ? 'photoNotice' : 'guest')}</small>
        {!published && (
          <label className="btn">
            <ImagePlus />
            {t('photo')}
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(e) => attempt(async () => choose(await thumbnail(e.target.files[0])))}
            />
          </label>
        )}
        {photo && !published && <img src={photo} className="art" alt="" />}
        <button
          className="btn tint"
          onClick={() => attempt(() => board(published ? 'unpublish' : 'publish', hike.id, photo))}
        >
          {t(published ? 'undoPost' : 'publishHike')}
        </button>
      </div>
    </details>
  )
}
