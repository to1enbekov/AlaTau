import { dateTime, measure, number } from '../trail/format'
import Week from './Week'
import Recorder from './Recorder.jsx'
import { downloadGPX } from './recorder'
import Offline from './Offline'
import Guide from './Guide'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MountainSnow, ArrowUpRight, Map, Pin, Footprints } from 'lucide-react'
import { useTrail, remote, selectTrack, uid, attempt, unwrap } from './state'
import { refresh } from './refresh'
import { tracks } from './tracks'
import { usePlan } from './usePlan'
import { label } from './hazards'
import { useState, lazy, Suspense } from 'react'
const Flyover = lazy(() => import('./Flyover'))
function Elevation({ track }) {
  const { t } = useTranslation(),
    [tilt, toggle] = useState(false)
  const heights = track.line.map((p) => p[2]),
    low = Math.min(...heights),
    high = Math.max(...heights)
  const pts = heights
    .map((v, i) => [(i / (heights.length - 1)) * 300, 94 - (84 * (v - low)) / (high - low)])
    .join(' ')
  return (
    <div>
      <div className="row spread">
        <strong>{t('elevation')}</strong>
        <button className="btn" onClick={() => toggle(!tilt)}>
          {tilt ? '2D' : '3D'}
        </button>
      </div>
      <svg viewBox="0 0 320 120" role="img" aria-label={t('elevation')}>
        <g transform={tilt ? 'translate(0 15) skewY(-3)' : 'translate(8 4)'}>
          {Array.from({ length: tilt ? 11 : 1 }, (_, i) => (
            <polygon
              key={i}
              points={'0,100 ' + pts + ' 300,100'}
              transform={'translate(' + (tilt ? 10 - i : 0) + ' ' + (tilt ? i - 10 : 0) + ')'}
              stroke="var(--forest)"
              fill={i === 10 || !tilt ? 'var(--mint)' : 'var(--color-primary)'}
              strokeWidth=".9"
            />
          ))}
        </g>
      </svg>
      <div className="row spread">
        <small>{measure(low, 'm')}</small>
        <b>↕ {measure(high - low, 'm')}</b>
        <small>{measure(high, 'm')}</small>
      </div>
    </div>
  )
}
export default function RoutesPage() {
  const { t } = useTranslation(),
    s = useTrail(),
    { track, forecasts, result, members, along, start } = usePlan()
  const [fly, show] = useState(false)
  return (
    <main className="page stack">
      <div className="row spread">
        <h1>{t('routes')}</h1>
        <Link className="btn tint" to="/catalog">
          {t('catalog')}
        </Link>
      </div>
      <Link className="btn tint" to="/trips">
        {t('findPeople')} · {t('feedTitle')}
      </Link>
      <div className="rail">
        {tracks.map((r) => (
          <button
            key={r.id}
            className={'btn ' + (r.id === track.id ? 'tint' : '')}
            onClick={() => selectTrack(r.id)}
          >
            {r.title}
          </button>
        ))}
      </div>
      <article className="panel stack">
        <div className="row spread">
          <h2 className="row">
            <MountainSnow />
            {track.title}
          </h2>
          <Link className="icon tint" to="/app" aria-label={t('map')}>
            <Map />
          </Link>
        </div>
        <img alt="" className="art" src={track.image} />
        <p>{track.description}</p>
        {track.road && <small>{t('roadPart')}</small>}
        <small>
          {measure(track.meters / 1000, 'km')} · {t('oneWay')} · {t('difficult')} {track.difficulty}/3
        </small>
        <b>
          ↑ {measure(track.ascent, 'm')} · ↓ {measure(track.descent, 'm')}
        </b>
        <small>
          {t('roundTrip')} · ≈ {measure(track.hours, 'h')}
        </small>
        {!s.demo && (
          <Link className="btn primary" to={'/app?walk=' + encodeURIComponent(track.id)}>
            <Footprints size={20} />
            {t('walkStart')}
          </Link>
        )}
        <button className="btn tint" aria-expanded={fly} onClick={() => show(!fly)}>
          {t('fly')}
        </button>
        {fly && (
          <Suspense fallback={<small>{t('videoLoading')}</small>}>
            <Flyover key={track.id} track={track} />
          </Suspense>
        )}
        <Elevation track={track} />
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
          GPX · {track.title}
        </button>
        <small>{t('trailCaution')}</small>
        {track.services.map(([x, y, k]) => (
          <small key={x}>
            {t(k)} · {y.toFixed(5)}, {x.toFixed(5)} · OSM
          </small>
        ))}
        {remote() && s.userId && (
          <button
            className="btn"
            onClick={() =>
              attempt(async () => {
                await unwrap(
                  remote()
                    .from('hiking_preferences')
                    .upsert({ user_id: uid(), track: s.profile.track === track.id ? null : track.id }),
                )
                await refresh()
              })
            }
          >
            <Pin />
            {t(s.profile.track === track.id ? 'planned' : 'plan')}
          </button>
        )}
      </article>
      {!s.demo && <Recorder deteriorating={forecasts.some((f) => f.code >= 95 || f.gust >= 60)} />}
      <article className="panel stack">
        <small>
          {t([10, 11, 0, 1, 2, 3].includes(new Date().getMonth()) ? 'seasonSnow' : 'seasonFlood')}
        </small>
        {forecasts.loading ? (
          <p>{t('feedLoading')}</p>
        ) : (
          <>
            {(result.factors.weather >= 65 || forecasts.some((f) => f.code >= 95 || f.gust >= 60)) && (
              <p className="danger">{t('decline')}</p>
            )}
            <div className={'riskBand ' + result.level}>
              <h2>
                {t('risk')} · {result.score}/100
              </h2>
              <strong>{t(result.level)}</strong>
            </div>
            {!result.complete && <small>{t('partial')}</small>}
            {Object.entries(result.factors).map(([k, v]) => (
              <div key={k} className="row spread">
                <span>
                  {t(k)} {result.assumed.includes(k) && <small>· {t('estimate')}</small>}
                </span>
                <b>{v == null ? '—' : Math.round(v)}</b>
              </div>
            ))}
            {along.some((p) => p.example) && <small>{t('noExamples')}</small>}
            <small>{t('experimental')}</small>
          </>
        )}
      </article>
      <section className="panel stack">
        <h2>{t('forecast')}</h2>
        <small>
          {forecasts.snapshot ? t('archiveWeather') : s.demo ? t('demoOnly') : 'Open-Meteo'} · Almaty (UTC+5)
        </small>
        {(forecasts.saved || forecasts.snapshot) && (
          <small>
            {t('updatedWeather')} · {dateTime(forecasts.saved || forecasts.snapshot)}
          </small>
        )}
        <small>
          {t('plannedWeather')} · {dateTime(forecasts.period || start)}
        </small>
        {forecasts.stale && (
          <b>
            {t('cachedWeather')} {dateTime(forecasts.saved)}
          </b>
        )}
        {forecasts.length ? (
          forecasts.map((r, i) => (
            <div key={i}>
              <b>
                {measure(r.alt, 'm')} · {number(r.temp)} °C {r.code >= 95 && ' · ⚡ ' + t('storm')}
              </b>
              <p className="muted">
                {t('wind')} {measure(r.wind, 'speed')} · {t('gusts')} {measure(r.gust, 'speed')} ·{' '}
                {measure(r.rain, 'mm')} · {t('snow')} {measure(r.snow, 'cm')}· 0 °C ↑ {measure(r.zero, 'm')}
              </p>
            </div>
          ))
        ) : (
          <p>{t('noWeather')}</p>
        )}
        <h3>{t('hazards')}</h3>
        {along.length ? (
          along.map((p) => (
            <p key={p.id} data-track-report={p.id}>
              {p.example && t('example') + ' · '}
              {t(label(p.kind))} · {t(p.status)} · {dateTime(p.created_at)}
            </p>
          ))
        ) : (
          <p>{t('noReports')}</p>
        )}
      </section>
      <Week track={track} members={members} />
      <section className="panel">
        <Guide mode="analysis" />
      </section>
      <h2>{t('services')}</h2>
      <Link className="btn primary" to={remote() ? '/marketplace' : '/trip-builder/' + track.id}>
        {t('chooseGuide')}
      </Link>
      {['catalog', 'marketplace', 'trips', 'challenges'].map((path, i) => (
        <Link className="btn spread" key={path} to={'/' + path}>
          {t(['catalog', 'services', 'events', 'achieve'][i])}
          <ArrowUpRight />
        </Link>
      ))}
    </main>
  )
}
