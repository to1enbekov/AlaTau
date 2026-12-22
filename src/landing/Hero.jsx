import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Play, Rotate3D } from 'lucide-react'
import { demoMode } from '../trail/links'
const Relief = lazy(() => import('../trail/Relief'))
class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
// Phones with few cores, data saver or reduced motion keep the picture until the visitor asks for 3D.
const heavy = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  navigator.connection?.saveData ||
  navigator.hardwareConcurrency < 5 ||
  !window.WebGL2RenderingContext
function Mountain({ scroll }) {
  const { t } = useTranslation(),
    [draw, show] = useState(false),
    [loaded, ready] = useState(false)
  const live = draw && loaded
  useEffect(() => {
    if (heavy()) return
    const timer = setTimeout(() => show(!!document.createElement('canvas').getContext('webgl2')), 2300)
    return () => clearTimeout(timer)
  }, [])
  function toggle() {
    ready(false)
    show(!draw)
  }
  return (
    <div className="mountain">
      <img
        src="/ridge.webp"
        fetchPriority="high"
        alt={t('almaty')}
        width="1280"
        height="880"
        style={{ opacity: live ? 0 : 1 }}
      />
      {draw && (
        <Boundary>
          <Suspense>
            <Relief scroll={scroll} ready={() => ready(true)} />
          </Suspense>
        </Boundary>
      )}
      <button className="spin" onClick={toggle} aria-label={(live ? '2D' : '3D') + ' · ' + t('rotate')}>
        <Rotate3D size={19} /> {live ? '2D' : '3D'}
      </button>
    </div>
  )
}
export default function Hero({ scroll }) {
  const { t } = useTranslation()
  return (
    <section className="hero" id="top">
      <h1>{t('title')}</h1>
      <p>{t('intro')}</p>
      <div className="heroActions">
        <Link className="btn primary" to="/app">
          {t('open')}
        </Link>
        <a className="btn" href="#install">
          {t('install')}
        </a>
      </div>
      <button className="demoLink" onClick={() => demoMode(true)}>
        <Play size={15} fill="currentColor" />
        {t('demo')}
      </button>
      <Mountain scroll={scroll} />
    </section>
  )
}
