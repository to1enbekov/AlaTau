import { useState, lazy, Suspense } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bus, Compass, FileDown, Footprints, Leaf, Map, Mountain, Pin, Plane, Search } from 'lucide-react'
import { measure } from './format'
import Recorder from './Recorder.jsx'
import { downloadGPX } from './recorder'
import Offline from './Offline'
import Elevation from './Elevation'
import Conditions, { RiskBand } from './Conditions'
import { Segments } from './Widgets'
import { List, Row } from '../ui/List'
import { useTrail, remote, selectTrack, uid, attempt, unwrap } from './state'
import { refresh } from './refresh'
import { tracks } from './tracks'
import { usePlan } from './usePlan'
import './map.css'
const Flyover = lazy(() => import('./Flyover'))
const views = ['overview', 'conditions', 'services']
function Overview({ track, forecasts }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [fly, show] = useState(false)
  const followed = s.profile.track === track.id
  async function follow() {
    await unwrap(
      remote()
        .from('hiking_preferences')
        .upsert({ user_id: uid(), track: followed ? null : track.id }),
    )
    await refresh()
  }
  return (
    <>
      <section className="panel stack">
        <Elevation track={track} />
        <button className="btn" aria-expanded={fly} onClick={() => show(!fly)}>
          <Plane size={18} />
          {t('fly')}
        </button>
        {fly && (
          <Suspense fallback={<small>{t('videoLoading')}</small>}>
            <Flyover key={track.id} track={track} />
          </Suspense>
        )}
      </section>
      <section className="panel stack">
        <h2>{t('offlineRoute')}</h2>
        <Offline />
        <button
          className="btn"
          onClick={() =>
            downloadGPX(
              track.line.map(([lon, lat, altitude]) => ({ lon, lat, altitude })),
              track.id,
            )
          }
        >
          <FileDown size={18} />
          {t('exportGPX')}
        </button>
        {remote() && s.userId && (
          <button className="btn" aria-pressed={followed} onClick={() => attempt(follow)}>
            <Pin size={18} />
            {t(followed ? 'planned' : 'plan')}
          </button>
        )}
      </section>
      {!s.demo && <Recorder deteriorating={forecasts.some((f) => f.code >= 95 || f.gust >= 60)} />}
      {track.services.length > 0 && (
        <List title={t('waterShelter')} note="OpenStreetMap">
          {track.services.map(([x, y, k]) => (
            <Row key={x} title={t(k)} value={y.toFixed(5) + ', ' + x.toFixed(5)} />
          ))}
        </List>
      )}
    </>
  )
}
function Services({ track }) {
  const { t } = useTranslation()
  return (
    <List title={track.title} note={t('catalogNote')}>
      <Row
        icon={Mountain}
        tone="green"
        title={t('chooseGuide')}
        detail={t('servicesHint')}
        to="/marketplace"
      />
      <Row icon={Bus} tone="blue" title={t('planTrip')} to={'/trip-builder/' + track.id} />
      <Row icon={Compass} tone="orange" title={t('findPeople')} to="/trips" />
      <Row icon={Leaf} tone="green" title={t('achieve')} to="/challenges" />
    </List>
  )
}
export default function RoutesPage() {
  const { t } = useTranslation(),
    s = useTrail(),
    plan = usePlan(),
    [params, setParams] = useSearchParams()
  const { track, result, forecasts } = plan
  const view = views.includes(params.get('view')) ? params.get('view') : 'overview'
  const facts = [
    [measure(track.meters / 1000, 'km'), t('oneWay')],
    ['↑ ' + measure(track.ascent, 'm'), '↓ ' + measure(track.descent, 'm')],
    ['≈ ' + measure(track.hours, 'h'), t('roundTrip')],
    [track.difficulty + '/3', t('difficult')],
  ]
  return (
    <main className="page stack">
      <div className="row spread">
        <h1>{t('routes')}</h1>
        <Link className="icon" to="/catalog" aria-label={t('catalog')}>
          <Search size={21} />
        </Link>
      </div>
      <div className="rail">
        {tracks.map((r) => (
          <button
            key={r.id}
            className={'btn chip ' + (r.id === track.id ? 'primary' : '')}
            aria-pressed={r.id === track.id}
            onClick={() => selectTrack(r.id)}
          >
            {r.title}
          </button>
        ))}
      </div>
      <Segments
        title={t('routes')}
        items={views.map((k) => [k, t(k)])}
        value={view}
        onChange={(next) =>
          setParams(next === 'overview' ? {} : { view: next }, { replace: true, preventScrollReset: true })
        }
      />
      {view === 'overview' && (
        <>
          <article className="panel stack routeCard">
            <img alt="" className="art" src={track.image} />
            <div className="stack tight">
              <h2>{track.title}</h2>
              <p className="muted">{track.description}</p>
            </div>
            <div className="metrics">
              {facts.map(([value, name]) => (
                <div key={name}>
                  <b>{value}</b>
                  <small>{name}</small>
                </div>
              ))}
            </div>
            <RiskBand result={result} loading={forecasts.loading} />
            <div className="row">
              {!s.demo && (
                <Link className="btn primary grow" to={'/app?walk=' + encodeURIComponent(track.id)}>
                  <Footprints size={20} />
                  {t('walkStart')}
                </Link>
              )}
              <Link className={s.demo ? 'btn primary grow' : 'icon'} to="/app" aria-label={t('map')}>
                <Map size={21} />
                {s.demo && t('map')}
              </Link>
            </div>
            <small>
              {t('trailCaution')} {track.road && t('roadPart')}
            </small>
          </article>
          <Overview track={track} forecasts={forecasts} />
        </>
      )}
      {view === 'conditions' && <Conditions plan={plan} />}
      {view === 'services' && <Services track={track} />}
    </main>
  )
}
