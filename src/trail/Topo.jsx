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
import { label } from './hazards'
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
  const [width, height] = size,
    labels = []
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
      {[...pins, ...(layers.hazards ? dots : []), ...(focus ? [{ ...focus, label: '+' }] : [])].map(
        (p, i) => {
          const [x, y] = projection(xy(p))
          if (x < 0 || x > 1000 || y < 0 || y > 900) return null
          let offset = 0,
            shift = 0
          if (p.label) {
            const cx = (x * width) / 1000,
              cy = (y * height) / 900,
              w = Math.min(75, 14 + p.label.length * 4.1)
            const trials = p.index
              ? [
                  [55, 35],
                  [-55, 35],
                  [55, -37],
                  [-55, -37],
                  [0, 80],
                  [0, -80],
                  [93, 0],
                  [-93, 0],
                ]
              : [[0, 0]]
            for (const [dx, dy] of trials) {
              const px = Math.max(w + 5, Math.min(width - w - 5, cx + dx)),
                py = cy + dy
              offset = px - cx
              shift = dy
              if (!labels.some((r) => Math.abs(r.y - py) < 36 && Math.abs(r.x - px) < r.w + w + 5)) break
            }
            labels.push({ x: cx + offset, y: cy + shift, w })
          }
          return (
            <div key={i} className="anchor" style={{ left: x / 10 + '%', top: y / 9 + '%' }}>
              {(offset !== 0 || shift !== 0) && (
                <>
                  <span className="anchorDot" />
                  <i
                    style={{
                      width: Math.hypot(offset, shift),
                      transform: 'rotate(' + Math.atan2(shift, offset) + 'rad)',
                    }}
                  />
                </>
              )}
              <button
                className={'pin ' + (p.kind ? 'riskPin' : '')}
                style={{ left: offset, top: shift }}
                aria-label={p.label || t(label(p.kind))}
                onClick={() => (p.kind ? onReport?.(p) : pick?.(p))}
              >
                {p.label || '!'}
              </button>
            </div>
          )
        },
      )}
      <span className="credit">
        {t('mapLite')} · <a href="https://www.openstreetmap.org/copyright">© OSM</a> · AWS DEM
      </span>
    </div>
  )
}
