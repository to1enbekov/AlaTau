const coords = (line, project) =>
  line
    .map((p) =>
      project(p)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')
import { projection as fixedProject, viewportFor, xy } from './geo'
import { useEffect, useState, useMemo, useRef } from 'react'
import VectorLabels from './VectorLabels'
import { Point } from './Markers'
import { cluster } from './pins'
import { useTranslation } from 'react-i18next'
import { WalkPin } from './Walk'
export default function Topo({
  track,
  layers,
  pins = [],
  reports = [],
  pick,
  focus,
  walkPosition,
  onReport,
  full = false,
  online = navigator.onLine,
}) {
  const { t } = useTranslation()
  const el = useRef(),
    [size, resize] = useState([380, 700])
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => resize([e.contentRect.width, e.contentRect.height]))
    observer.observe(el.current)
    return () => observer.disconnect()
  }, [])
  const [width, height] = size
  const [paths, setPaths] = useState([])
  useEffect(() => {
    fetch('/paths.geojson')
      .then((r) => r.json())
      .then((d) => setPaths(d.geometry.coordinates))
      .catch(() => {})
  }, [])
  const { projection, unproject, fixed } = useMemo(() => viewportFor(track), [track])
  const [features, show] = useState([])
  useEffect(() => {
    if (!full) return
    let live = true
    import('./vector')
      .then((m) => m.overlay(track.id, unproject, online))
      .then((data) => {
        if (live) show(data)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [full, track.id, unproject, online])
  const pathsLayer = useMemo(
    () => paths.map((line, i) => <polyline key={i} points={coords(line, fixedProject)} />),
    [paths],
  )
  const dots = reports.filter((p) => layers.coverage || !['signal', 'offline'].includes(p.kind))
  const gpsXY = walkPosition && projection(xy(walkPosition))
  return (
    <div className={fixed ? 'topo' : 'topo schematic'} ref={el}>
      {features.length > 0 && (
        <VectorLabels pins={pins} features={features} projection={projection} width={width} height={height} />
      )}
      <svg
        viewBox="0 0 1000 900"
        preserveAspectRatio="none"
        onClick={(e) => {
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM().inverse(),
          )
          pick?.(unproject([p.x, p.y]))
        }}
      >
        {fixed && <g className="sidepaths">{pathsLayer}</g>}
        {layers.routes && (
          <>
            <polyline className="halo" points={coords(track.line, projection)} />
            <polyline className="route" points={coords(track.line, projection)} />
          </>
        )}
        {layers.heat &&
          dots.map((p) => (
            <circle
              key={p.id}
              cx={projection(xy(p))[0]}
              cy={projection(xy(p))[1]}
              r="98"
              fill="var(--color-danger)"
              opacity=".18"
            />
          ))}
      </svg>
      {cluster(
        [
          ...(layers.hazards ? dots : []),
          ...pins,
          ...(focus && !focus.kind ? [{ ...focus, label: '+' }] : []),
        ],
        (p) => {
          const [x, y] = projection(xy(p))
          return [(x * width) / 1000, (y * height) / 900]
        },
      ).map((p) =>
        p.x < 0 || p.x > width || p.y < 0 || p.y > height ? null : (
          <div
            key={p.user_id && p.index ? p.user_id : p.id || p.label}
            className="anchor"
            style={{ left: p.x, top: p.y, zIndex: p.focused ? 6 : p.index ? 5 : p.kind ? 4 : 2 }}
          >
            <Point p={p} activate={(v) => (v.kind ? onReport?.(v) : pick?.(v))} />
          </div>
        ),
      )}
      {gpsXY && gpsXY.every((v, i) => v >= 0 && v <= [1000, 900][i]) && (
        <span
          className="anchor"
          style={{ left: (gpsXY[0] * width) / 1000, top: (gpsXY[1] * height) / 900, zIndex: 7 }}
          role="img"
          aria-label={t('walkHere')}
        >
          <WalkPin heading={walkPosition.heading} />
        </span>
      )}
      <span className="credit">
        {online
          ? features.length
            ? 'OpenFreeMap'
            : t('baseMap')
          : t('mapStored') + (features.length ? ' · OpenFreeMap' : '')}{' '}
        · <a href="https://www.openstreetmap.org/copyright">© OSM</a> · AWS DEM
      </span>
    </div>
  )
}
