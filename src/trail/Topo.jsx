import { projection, unproject, xy } from './geo'
import { useEffect, useState, useMemo, useRef } from 'react'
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
  const coords = (line) =>
    line
      .map((p) =>
        projection(p)
          .map((n) => n.toFixed(1))
          .join(','),
      )
      .join(' ')
  const pathsLayer = useMemo(
    () => paths.map((line, i) => <polyline key={i} points={coords(line)} />),
    [paths],
  )
  const dots = reports.filter((p) => layers.coverage || !['signal', 'offline'].includes(p.kind))
  return (
    <div className="topo" ref={el}>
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
        <g className="sidepaths">{pathsLayer}</g>
        {layers.routes && (
          <>
            <polyline className="halo" points={coords(track.line)} />
            <polyline className="route" points={coords(track.line)} />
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
                aria-label={p.label || p.kind}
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
