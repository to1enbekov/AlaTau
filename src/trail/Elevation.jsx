import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { measure } from './format'
export default function Elevation({ track }) {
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
        <h3>{t('elevation')}</h3>
        <button className="btn compact" aria-pressed={tilt} onClick={() => toggle(!tilt)}>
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
