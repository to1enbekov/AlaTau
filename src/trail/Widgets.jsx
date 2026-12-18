import { Minus, Plus, ChevronDown, Check } from 'lucide-react'
import { useState } from 'react'
import Sheet from './Sheet'
export function Segments({ items, value, onChange, title }) {
  return (
    <div role="group" aria-label={title} className="segments">
      {items.map(([k, v]) => (
        <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>
          {v}
        </button>
      ))}
    </div>
  )
}
export function Picker({ items, value, onChange, title, name }) {
  const [shown, show] = useState(false)
  return (
    <div>
      {name && <input name={name} type="hidden" value={value} />}
      <button type="button" className="btn spread w-full" aria-label={title} onClick={() => show(true)}>
        {items.find(([k]) => k === value)?.[1]}
        <ChevronDown size={18} />
      </button>
      {shown && (
        <Sheet title={title} close={() => show(false)}>
          {items.map(([k, v]) => (
            <button
              type="button"
              className={'btn spread ' + (k === value ? 'tint' : '')}
              key={k}
              onClick={() => {
                onChange(k)
                show(false)
              }}
            >
              {v}
              {k === value && <Check size={18} />}
            </button>
          ))}
        </Sheet>
      )}
    </div>
  )
}
export function Stepper({ title, name, initial, min = 50, max = 5000, step = 50, onChange }) {
  const [n, change] = useState(initial)
  function update(delta) {
    const next = Math.max(min, Math.min(max, n + delta))
    change(next)
    onChange?.(next)
  }
  return (
    <div className="row spread">
      <span>{title}</span>
      <input type="hidden" name={name} value={n} />
      <div className="stepper row">
        <button type="button" aria-label={title + ' −'} disabled={n <= min} onClick={() => update(-step)}>
          <Minus size={18} />
        </button>
        <b>{n}</b>
        <button type="button" aria-label={title + ' +'} disabled={n >= max} onClick={() => update(step)}>
          <Plus size={18} />
        </button>
      </div>
    </div>
  )
}
