import { active } from './hazards'
import { measure, number } from '../trail/format'
import { lazy, Suspense, useState, useEffect, useCallback } from 'react'
import {
  Wifi,
  WifiOff,
  Layers,
  LocateFixed,
  ChevronDown,
  MapPin,
  MountainSnow,
  TriangleAlert,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTrail, selectTrack, locate, attempt } from './state'
import { byId, tracks, onTrack } from './tracks'
import { trailDistance } from './geo'
import { people } from './pins'
import Reports from './Reports'
import Topo from './Topo'
import Sheet from './Sheet'
import './map.css'
import { usePlan } from './usePlan'
function Weather() {
  const { forecasts } = usePlan(),
    { t } = useTranslation()
  return (
    <div className="alert">
      {forecasts.length && !forecasts.stale
        ? forecasts.map((f) => measure(f.alt) + ' · ' + number(f.temp) + '°').join(' / ')
        : t('noWeather')}
    </div>
  )
}
const Guide = lazy(() => import('./Guide'))
const Map3D = lazy(() => import('./Map3D'))
export default function MapPage() {
  const s = useTrail(),
    { t } = useTranslation(),
    track = byId(s.trackId)
  const [sheet, show] = useState(''),
    [focus, center] = useState(null)
  const reportId = new URLSearchParams(location.search).get('report')
  const linked = reportId && s.reports.find((p) => p.id === reportId && active(p, s.demoTime))
  const [layers, change] = useState({
    terrain: !!window.WebGL2RenderingContext,
    tilt: false,
    routes: true,
    hazards: true,
    heat: false,
    coverage: true,
    weather: false,
  })
  useEffect(() => {
    const retry = () => {
      if (window.WebGL2RenderingContext) change((old) => ({ ...old, terrain: true }))
    }
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [])
  const pins = [
    { ...onTrack(track, 0), label: t('startPin'), startPin: true },
    { ...onTrack(track, 1), label: track.title },
    ...people(s),
    ...(s.gps && !s.demo ? [{ ...s.gps, label: 'GPS' }] : []),
  ]
  const reports = s.reports.filter((p) => active(p, s.demoTime))
  const props = {
    track,
    layers,
    pins,
    reports: reports.map((r) => ({
      ...r,
      focused: r.id === reportId || (r.id === 'stone' && [2, 3].includes(s.stage)),
    })),
    focus: focus || linked || null,
    pick: (p) => {
      center(p)
      if (sheet === 'pick') show('placed')
    },
    onReport: (p) => show(p),
    fallback: useCallback(() => change((old) => ({ ...old, terrain: false })), [change]),
  }
  const lite = <Topo key={track.id} {...props} full online={s.network} />
  return (
    <main className="mapPage">
      {layers.terrain && s.network ? (
        <Suspense fallback={<Topo {...props} online={true} />}>
          <Map3D key={track.id} {...props} />
        </Suspense>
      ) : (
        lite
      )}
      <div className="mapTop stack">
        <div className="row spread">
          <button className="mapTitle glass row" onClick={() => show('routes')}>
            <MountainSnow />
            <span>{track.title}</span>
            <ChevronDown size={18} />
          </button>
          <span
            data-realtime={s.realtime}
            className="glass rounded-full p-2"
            role="img"
            aria-label={t(s.network ? 'online' : 'offline')}
          >
            {s.network ? <Wifi size={17} /> : <WifiOff size={17} />}
          </span>
          <button aria-label={t('layers')} className="icon glass" onClick={() => show('layers')}>
            <Layers />
          </button>
        </div>
        {sheet !== 'pick' && reports.some((p) => p.example) && (
          <small className="glass self-start rounded-xl px-3 py-2">{t('examples')}</small>
        )}
        {linked && sheet !== 'pick' && (
          <button className="btn glass" style={{ pointerEvents: 'auto' }} onClick={() => show(linked)}>
            {t('viewReport')} · {linked.lat.toFixed(4)}, {linked.lon.toFixed(4)}
          </button>
        )}
        {layers.weather && <Weather />}
        {s.alerts
          .filter((a) => new Date(a.expires_at) > new Date())
          .map((a) => (
            <div key={a.id} className="alert">
              {a.message}
            </div>
          ))}
      </div>
      <div className="mapFoot stack">
        <div className="row spread">
          <button className="btn glass" onClick={() => show('digest')}>
            ✦ {t('digest')}
          </button>
          <div className="row">
            {s.network && !!window.WebGL2RenderingContext && (
              <button
                aria-label={t('tilt')}
                aria-pressed={layers.tilt}
                className="icon glass"
                onClick={() => change({ ...layers, terrain: true, tilt: !layers.tilt })}
              >
                {layers.tilt ? '2D' : '3D'}
              </button>
            )}
            <button
              aria-label={t('GPS')}
              className="icon glass self-end"
              onClick={() => attempt(async () => center(await locate()))}
            >
              <LocateFixed />
            </button>
          </div>
        </div>
        <div className="row">
          <button className="btn glass grow" onClick={() => show('near')}>
            <TriangleAlert size={19} />
            {t('near')} · {reports.filter((r) => trailDistance(r, track.line) < 300).length}
          </button>
          <button className="btn primary grow" onClick={() => show('report')}>
            <MapPin size={19} />
            {t('report')}
          </button>
        </div>
      </div>
      {sheet === 'layers' && (
        <Sheet title={t('layers')} close={() => show('')}>
          {Object.entries(layers).map(([k, v]) => (
            <label key={k} className="row spread toggle">
              {t(k)}
              <input type="checkbox" checked={v} onChange={() => change({ ...layers, [k]: !v })} />
            </label>
          ))}
        </Sheet>
      )}
      {sheet === 'routes' && (
        <Sheet title={t('routes')} close={() => show('')}>
          {tracks.map((r) => (
            <button
              className="btn"
              key={r.id}
              onClick={() => {
                selectTrack(r.id)
                show('')
                center(null)
              }}
            >
              {r.title} · {measure(r.meters / 1000, 'km')}
            </button>
          ))}
        </Sheet>
      )}
      {sheet === 'digest' && (
        <Sheet title={t('guide')} close={() => show('')}>
          <Suspense>
            <Guide mode="digest" />
          </Suspense>
        </Sheet>
      )}
      <Reports {...{ show, sheet, focus, reports }} />
    </main>
  )
}
