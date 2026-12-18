const coords = (line, project) =>
  line
    .map((p) =>
      project(p)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')
import { projection as fixedProject, unproject as fixedUnproject, xy } from './geo'
import { useEffect, useState, useMemo, useRef } from 'react'
import { Point } from './Markers'
import { cluster } from './pins'
import { useTranslation } from 'react-i18next'
export default function Topo({ track, layers, pins = [], reports = [], pick, focus, onReport }) {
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
  const fixed = ['furmanov', 'panorama', 'kim'].includes(track.id)
  const drawing = useMemo(() => {
    if (fixed) return { projection: fixedProject, unproject: fixedUnproject }
    const xs = track.line.map((p) => p[0]),
      ys = track.line.map((p) => p[1])
    const x = Math.min(...xs),
      y = Math.max(...ys)
    const w = Math.max(...xs) - x || 0.001,
      h = y - Math.min(...ys) || 0.001
    return {
      projection: ([a, b]) => [125 + ((a - x) * 750) / w, 190 + ((y - b) * 500) / h],
      unproject: ([a, b]) => ({ lon: x + ((a - 125) * w) / 750, lat: y - ((b - 190) * h) / 500 }),
    }
  }, [fixed, track])
  const { projection, unproject } = drawing
  const pathsLayer = useMemo(
    () => paths.map((line, i) => <polyline key={i} points={coords(line, fixedProject)} />),
    [paths],
  )
  const dots = reports.filter((p) => layers.coverage || !['signal', 'offline'].includes(p.kind))
  return (
    <div className={fixed ? 'topo' : 'topo schematic'} ref={el}>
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
        [...(layers.hazards ? dots : []), ...pins, ...(focus ? [{ ...focus, label: '+' }] : [])],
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
      <span className="credit">
        {t('mapLite')} · <a href="https://www.openstreetmap.org/copyright">© OSM</a> · AWS DEM
      </span>
    </div>
  )
}
