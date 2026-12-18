import { useEffect, useRef, useState } from 'react'
import { Bell, Play, Pause, SkipForward, RotateCcw, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { get, set, useTrail, demoMode } from './state'
import { setup, frame, scenes } from './scenario'
function step(time, base) {
  set(frame(time, base, get()))
}
export default function Demo() {
  const { t } = useTranslation(),
    s = useTrail(),
    clock = useRef(0),
    base = useRef(0)
  const [speed, change] = useState(1),
    [paused, pause] = useState(false)
  function reset() {
    base.current = Date.now()
    clock.current = 0
    set(setup(base.current))
    step(0, base.current)
  }
  useEffect(() => {
    if (get().demo) reset()
  }, [])
  useEffect(() => {
    if (!s.demo || paused) return
    const timer = setInterval(() => {
      if (!get().demo || clock.current >= 60 || get().groups[0]?.returned_at || document.hidden) return
      clock.current = Math.min(60, clock.current + speed * 0.5)
      step(clock.current, base.current)
    }, 500)
    return () => clearInterval(timer)
  }, [speed, paused, s.demo])
  useEffect(() => {
    if (s.demo && s.stage > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      navigator.vibrate?.([25, 40, 30])
  }, [s.stage, s.demo])
  if (!s.demo) return null
  return (
    <aside className="demoBar">
      <div className="demoControls row spread">
        <b>{t('demo')}</b>
        <button onClick={() => pause(!paused)} aria-label={t(paused ? 'resume' : 'pause')}>
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          onClick={() => {
            clock.current = Math.min(60, (Math.floor(clock.current / 10) + 1) * 10)
            step(clock.current, base.current)
          }}
          aria-label={t('next')}
        >
          <SkipForward />
        </button>
        <select aria-label={t('speed')} value={speed} onChange={(e) => change(+e.target.value)}>
          {[0.5, 1, 2, 4].map((n) => (
            <option value={n} key={n}>
              {n}×
            </option>
          ))}
        </select>
        <button
          aria-label={t('restart')}
          onClick={() => {
            reset()
            pause(false)
          }}
        >
          <RotateCcw />
        </button>
        <button aria-label={t('exitDemo')} onClick={() => demoMode(false)}>
          <X />
        </button>
      </div>
      <div className={'demoStatus pushStage stage' + s.stage} role="status" key={s.stage}>
        <Bell size={16} />
        {(s.stage || 0) + 1}/7 · {t(scenes[s.stage || 0])}
      </div>
    </aside>
  )
}
