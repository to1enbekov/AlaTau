import { useState, useRef, useEffect } from 'react'
import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dateOnly, wallTime, parseWall, clock } from './format'
import Sheet from './Sheet'
import './map.css'
function Wheel({ value, options, onSelect }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const id = requestAnimationFrame(() => {
      el.scrollTop = (el.querySelector('[aria-pressed=true]')?.offsetTop || 0) - 88
    })
    return () => cancelAnimationFrame(id)
  }, [value])
  return (
    <div className="timeWheel" ref={ref}>
      {options.map(([k, v]) => (
        <button type="button" key={k} aria-pressed={value === k} onClick={() => onSelect(k)}>
          {v}
        </button>
      ))}
    </div>
  )
}
const digits = (n) =>
  Array.from({ length: n }, (_, i) => [String(i).padStart(2, '0'), String(i).padStart(2, '0')])
export default function TimePicker({ title, name, value, onChange }) {
  const { t } = useTranslation(),
    [draft, set] = useState(''),
    [base] = useState(() => Date.now())
  const parts = (draft || value).split(/[T:]/)
  const dates = Array.from({ length: 366 }, (_, i) => {
    const time = base + i * 86400000
    return [wallTime(time).slice(0, 10), dateOnly(time)]
  })
  const update = (i, k) => {
    const a = [...parts]
    a[i] = k
    set(a[0] + 'T' + a[1] + ':' + a[2])
  }
  return (
    <div className="stack">
      <span>{title}</span>
      <input type="hidden" name={name} value={value} />
      <button className="btn spread" type="button" aria-label={title} onClick={() => set(value)}>
        {dateOnly(parseWall(value))} · {clock(parseWall(value))}
        <CalendarClock size={20} />
      </button>
      {draft && (
        <Sheet title={title} close={() => set('')}>
          <div className="pickerColumns">
            {[dates, digits(24), digits(60)].map((options, i) => (
              <Wheel key={i} value={parts[i]} options={options} onSelect={(v) => update(i, v)} />
            ))}
          </div>
          <button
            className="btn primary"
            type="button"
            onClick={() => {
              onChange(draft)
              set('')
            }}
          >
            {t('save')} · {clock(parseWall(draft))}
          </button>
        </Sheet>
      )}
    </div>
  )
}
