import Story from './Story'
import { loadSnapshot, saveSnapshot } from './outbox'
import { uid } from './state'
import { measure } from '../trail/format'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigation } from 'lucide-react'
import { useTrail, attempt, locate, set, get, notify } from './state'
import { byId } from './tracks'
import { nearest, bearing, downloadGPX, statistics } from './recorder'
import { distance } from './geo'
export default function Recorder({ deteriorating }) {
  const s = useTrail(),
    { t } = useTranslation(),
    [heading, orient] = useState(null),
    [enabled, enable] = useState(false)
  const points = s.recorded || [],
    stats = statistics(points),
    track = byId(s.trackId)
  const owner = uid()
  const key = 'record:' + owner
  useEffect(() => {
    let live = true
    loadSnapshot(key)
      .then((row) => {
        if (live && row && get().recording === undefined && !get().recorded) set(row)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [key])
  function persist(patch) {
    const row = { recorded: get().recorded || [], recordPhoto: get().recordPhoto || '', ...patch }
    set(row)
    return saveSnapshot(key, row)
  }
  const [rally, preferRally] = useState(false)
  const match = s.messages.findLast((m) => m.rally)?.body?.match(/(-?\d+\.\d+), (-?\d+\.\d+)$/)
  const point = match && { lat: Number(match[1]), lon: Number(match[2]) }
  const target = rally && point
  const dest = s.gps && (target ? { ...point, meters: distance(s.gps, point) } : nearest(s.gps, track.line))
  const degrees = dest ? bearing(s.gps, dest) : 0
  useEffect(() => {
    if (!enabled) return
    const rotate = (e) => {
      if (e.webkitCompassHeading != null) orient(e.webkitCompassHeading)
      else if (e.absolute && e.alpha != null) orient(360 - e.alpha)
    }
    window.addEventListener('deviceorientationabsolute', rotate)
    window.addEventListener('deviceorientation', rotate)
    return () => {
      window.removeEventListener('deviceorientationabsolute', rotate)
      window.removeEventListener('deviceorientation', rotate)
    }
  }, [enabled])
  async function compass() {
    if (window.DeviceOrientationEvent?.requestPermission)
      await window.DeviceOrientationEvent.requestPermission()
    enable(true)
    await locate()
  }
  function toggle() {
    if (s.recording !== undefined) {
      navigator.geolocation.clearWatch(s.recording)
      set({ recording: undefined })
      return persist({})
    }
    if (!navigator.geolocation) throw Error(t('gpsError'))
    const recording = navigator.geolocation.watchPosition(
      ({ coords: c, timestamp: at }) => {
        if (c.accuracy > 50 || get().recording !== recording) return
        if (get().toast === t('gpsWait')) set({ toast: '' })
        const p = { lon: c.longitude, lat: c.latitude, altitude: c.altitude, at }
        const rows = get().recorded || []
        if (!rows.length || distance(p, rows.at(-1)) >= 10) {
          set({
            recorded: [...rows, p],
            gps: { ...p, accuracy: c.accuracy, updated_at: new Date(at).toISOString() },
          })
          if (rows.length % 10 === 0) attempt(() => persist({}))
        }
      },
      (error) => {
        if (get().recording !== recording) return
        if (error.code !== 1) {
          notify(t('gpsWait'))
          return
        }
        notify(t('gpsError'))
        navigator.geolocation.clearWatch(recording)
        set({ recording: undefined })
      },
      { enableHighAccuracy: true, maximumAge: 5000 },
    )
    set({ recording })
  }
  return (
    <details className="panel slim">
      <summary className="disclosure font-semibold">{t('recorder')}</summary>
      <div className="stack mt-3">
        <small>{t('recordHint')}</small>
        <div className="row">
          <button className="btn grow" onClick={() => attempt(toggle)}>
            {t(s.recording === undefined ? 'record' : 'stop')}
          </button>
          <button
            className="btn grow"
            disabled={!points.length}
            onClick={() => downloadGPX(points, 'AlaTau')}
          >
            GPX
          </button>
        </div>
        <b>
          {measure(stats.meters / 1000, 'km', 2)} · ↑{measure(Math.round(stats.climb), 'm')}
        </b>
        {points.length > 1 && s.recording === undefined && (
          <Story
            points={points}
            photo={s.recordPhoto}
            onPhoto={(recordPhoto) => persist({ recordPhoto })}
            onReset={() => {
              if (confirm(t('againTrack') + '?')) attempt(() => persist({ recorded: [], recordPhoto: '' }))
            }}
          />
        )}
        {points.length > 1 && (
          <>
            {deteriorating && <b className="danger">{t('decline')}</b>}
            <button
              className="btn"
              onClick={() =>
                downloadGPX(
                  points
                    .slice()
                    .reverse()
                    .map(({ lon, lat, altitude }) => ({ lon, lat, altitude })),
                  'AlaTau-return',
                )
              }
            >
              {t('retracing')} · GPX
            </button>
            <small>{t('retracingHint')}</small>
          </>
        )}
        {point && (
          <label className="row spread">
            {t('rally')}
            <input type="checkbox" checked={rally} onChange={(e) => preferRally(e.target.checked)} />
          </label>
        )}
        <button className="btn" onClick={() => attempt(compass)}>
          <Navigation style={{ transform: 'rotate(' + (degrees - (heading || 0) - 45) + 'deg)' }} />
          {t('compass')}
        </button>
        {dest && (
          <p>
            {t(target ? 'rally' : 'nearest')} · {measure(Math.round(dest.meters), 'm')} ·{' '}
            {Math.round(degrees)}° N {heading === null ? '· ' + t('noHeading') : ''}
          </p>
        )}
        <small>{t('directionHint')}</small>
      </div>
    </details>
  )
}
