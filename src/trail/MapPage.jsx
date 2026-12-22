import { active } from './hazards'
import { measure, number } from '../trail/format'
import { lazy, Suspense, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Wifi,
  WifiOff,
  Layers,
  LocateFixed,
  ChevronDown,
  MapPin,
  MountainSnow,
  TriangleAlert,
  Sparkles,
  Check,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTrail, selectTrack, locate, attempt } from './state'
import { byId, tracks, onTrack } from './tracks'
import { trailDistance } from './geo'
import { people } from './pins'
import Reports from './Reports'
import Topo from './Topo'
import Sheet from './Sheet'
import { WalkStatus } from './Walk'
import { useWalk } from './useWalk'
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
    [params, setParams] = useSearchParams()
  const routeId = params.get('walk')
  const walkId = !s.demo && tracks.some((r) => r.id === routeId) ? routeId : null
  const track = byId(walkId || s.trackId)
  const walking = useWalk(walkId)
  const walkPosition = walkId ? walking?.position : null
  const [pausedFor, pause] = useState(null)
  const following = walkId !== pausedFor
  function stopWalking() {
    pause(null)
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('walk')
        return next
      },
      { replace: true },
    )
  }
  useEffect(() => {
    if (walkId && s.trackId !== walkId) selectTrack(walkId)
  }, [walkId, s.trackId])
  const [sheet, show] = useState(''),
    [focus, center] = useState(null)
  const reportId = params.get('report')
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
    ...(s.gps && !s.demo && !walkId ? [{ ...s.gps, label: 'GPS' }] : []),
  ]
  const reports = s.reports.filter((p) => active(p, s.demoTime))
  const props = {
    track,
    layers: walkId ? { ...layers, routes: true } : layers,
    pins,
    reports: reports.map((r) => ({
      ...r,
      focused: r.id === reportId || (r.id === 'stone' && [2, 3].includes(s.stage)),
    })),
    focus: focus || linked || null,
    walkPosition,
    followWalk: following && !sheet,
    onWalkDrag: () => {
      if (walkId) pause(walkId)
    },
    pick: (p) => {
      center(p)
      if (sheet === 'pick') show('placed')
    },
    onReport: (p) => show(p),
    fallback: useCallback(() => change((old) => ({ ...old, terrain: false })), [change]),
  }
  const lite = <Topo key={track.id} {...props} full online={s.network} />
  return (
    <main className={walkId ? 'mapPage walkMap' : 'mapPage'}>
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
            className="glass netState"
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
        {walkId && sheet !== 'pick' && <WalkStatus track={track} reading={walking} stop={stopWalking} />}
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
            <Sparkles size={18} />
            {t('digest')}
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
            {(!walkId || (layers.terrain && s.network)) && (
              <button
                aria-label={t(walkId ? 'walkCenter' : 'GPS')}
                aria-pressed={walkId ? following : undefined}
                className={'icon self-end ' + (walkId && following ? 'tint' : 'glass')}
                onClick={() => {
                  if (walkId) {
                    center(null)
                    pause(null)
                  } else attempt(async () => center(await locate()))
                }}
              >
                <LocateFixed />
              </button>
            )}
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
          <div className="list plainList">
            {tracks.map((r) => (
              <button
                className="listRow"
                key={r.id}
                onClick={() => {
                  if (walkId) stopWalking()
                  selectTrack(r.id)
                  show('')
                  center(null)
                }}
              >
                <span className="rowText">{r.title}</span>
                <span className="rowValue">{measure(r.meters / 1000, 'km')}</span>
                {r.id === track.id && <Check size={18} />}
              </button>
            ))}
          </div>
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
