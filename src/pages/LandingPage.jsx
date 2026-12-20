import { lazy, Suspense, useEffect, useState, useRef, Component } from 'react'
import { measure } from '../trail/format'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight, ArrowDownToLine, Play, Bell, Rotate3D, MountainSnow } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import Controls from '../Controls'
import { promptInstall } from '../install'
import { demoMode } from '../trail/links'
import './landing.css'
const Relief = lazy(() => import('../trail/Relief')),
  Explore = lazy(() => import('../trail/Explore'))
const apk = 'https://github.com/to1enbekov/AlaTau/releases/download/v1.3.0/AlaTau.apk'
class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
function Install() {
  const { t } = useTranslation(),
    [platform, choose] = useState(/Android/.test(navigator.userAgent) ? 'Android' : 'iOS')
  return (
    <section id="install" className="installBlock">
      <div className="stack">
        <h2>{t('installApp')}</h2>
        <div className="chips">
          {['iOS', 'Android'].map((p) => (
            <button key={p} className={'btn ' + (p === platform ? 'primary' : '')} onClick={() => choose(p)}>
              {p}
            </button>
          ))}
        </div>
        {platform === 'iOS' ? (
          <ol className="iosSteps">
            {['iosOpen', 'iosShare', 'iosHome'].map((key, i) => (
              <li key={key}>
                <span>{i + 1}</span>
                {t(key)}
              </li>
            ))}
          </ol>
        ) : (
          <>
            <p>{t('installAndroid')}</p>
            <button
              className="btn"
              onClick={async () => {
                if (!(await promptInstall())) document.querySelector('#android-tip').hidden = false
              }}
            >
              {t('install')}
            </button>
            <p id="android-tip" hidden>
              {t('installAndroid')}
            </p>
            <a className="btn primary" href={apk}>
              <ArrowDownToLine />
              {t('apk')} · v1.3.0 · ≈ {measure(6, 'MB')}
            </a>
          </>
        )}
      </div>
      {platform === 'Android' && <QRCodeSVG value={apk} size={148} marginSize={3} />}
    </section>
  )
}
function Mountain({ scroll }) {
  const [draw, show] = useState(false),
    [loaded, ready] = useState(false),
    { t } = useTranslation()
  useEffect(() => {
    if (
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      navigator.connection?.saveData ||
      navigator.hardwareConcurrency < 5 ||
      !window.WebGL2RenderingContext
    )
      return
    const timer = setTimeout(() => show(!!document.createElement('canvas').getContext('webgl2')), 2300)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="mountain" aria-label={t('almaty')}>
      <img
        src="/ridge.webp"
        fetchPriority="high"
        alt={t('almaty')}
        width="1280"
        height="880"
        style={{ opacity: loaded && draw ? 0 : 1 }}
      />
      {draw && (
        <Boundary>
          <Suspense>
            <Relief scroll={scroll} ready={() => ready(true)} />
          </Suspense>
        </Boundary>
      )}
      <button
        className="spin"
        onClick={() => {
          ready(false)
          show(!draw)
        }}
        aria-label={(draw && loaded ? '2D' : '3D') + ' · ' + t('rotate')}
      >
        <Rotate3D size={19} /> {draw && loaded ? '2D' : '3D'}
      </button>
    </div>
  )
}
export default function LandingPage() {
  const { t } = useTranslation(),
    scroll = useRef(0),
    section = useRef(),
    [visible, reveal] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) reveal(true)
      },
      { root: section.current.closest('main'), rootMargin: '260px' },
    )
    observer.observe(section.current)
    if (location.hash === '#install') document.getElementById('install').scrollIntoView()
    return () => observer.disconnect()
  }, [])
  return (
    <main
      className="landing"
      onScroll={(e) => {
        scroll.current = e.currentTarget.scrollTop
        for (const frame of e.currentTarget.querySelectorAll('.phoneFrame')) {
          const y = frame.parentElement.getBoundingClientRect().top
          frame.style.setProperty(
            '--spin',
            Math.max(-18, Math.min(18, (y - innerHeight * 0.3) * 0.04)) + 'deg',
          )
        }
      }}
    >
      <header className="landBar row spread">
        <a href="#top" className="brand row">
          <img width="42" height="42" alt="" src="/icon-192.png" />
          AlaTau
        </a>
        <nav className="row">
          <a href="#how">{t('how')}</a>
          <a href="#install">{t('install')}</a>
          <a href="#about">{t('about')}</a>
        </nav>
        <Controls />
      </header>
      <section className="hero" id="top">
        <div className="heroText stack">
          <span className="kicker row">
            <MountainSnow size={19} />
            {t('almaty')}
          </span>
          <h1>{t('title')}</h1>
          <p>{t('intro')}</p>
          <div className="chips">
            <Link className="btn primary" to="/app">
              {t('open')} <ArrowUpRight size={21} />
            </Link>
            <a className="btn" href="#install">
              {t('install')}
            </a>
          </div>
          <button className="demoLink row" onClick={() => demoMode(true)}>
            <Play size={16} fill="currentColor" />
            {t('demo')}
          </button>
        </div>
        <Mountain scroll={scroll} />
      </section>
      <div className="sections stack">
        <section className="problem">
          <h2>{t('why')}</h2>
          <p>{t('problem')}</p>
        </section>
        <section className="stack">
          <h2>{t('difference')}</h2>
          <p>{t('differenceText')}</p>
        </section>
        <div className="pillars">
          {[
            ['crowdsourcing', 'communityText', 'map'],
            ['coordination', 'groupText', 'group'],
            ['sos', 'sosText', 'sos'],
          ].map(([k, v, image]) => (
            <article key={k} className="panel stack">
              <div className="phoneView">
                <div className="phoneFrame">
                  <img
                    src={
                      '/preview/' +
                      (document.documentElement.lang === 'ru' ? '' : document.documentElement.lang + '/') +
                      image +
                      '.webp'
                    }
                    alt={t(k)}
                    loading="lazy"
                    width="206"
                    height="445"
                  />
                </div>
              </div>
              <h3>{t(k)}</h3>
              <p>{t(v)}</p>
            </article>
          ))}
        </div>
        <section className="demoStory panel stack">
          <h2>{t('simulate')}</h2>
          <div className="storyLine">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="storyEvents">
            {['walking', 'behind', 'rockfall', 'alarmDemo', 'completed'].map((k, i) => (
              <b key={k} style={{ animationDelay: i * 3 + 's' }}>
                <Bell size={18} />
                {t(k)}
              </b>
            ))}
          </div>
          <Link
            className="btn primary"
            to="/app"
            onClick={(e) => {
              e.preventDefault()
              demoMode(true)
            }}
          >
            {t('open')} · {t('demo')}
          </Link>
        </section>
        <section className="stack" id="how">
          <h2>{t('how')}</h2>
          <div className="steps">
            {[1, 2, 3, 4].map((i) => (
              <div key={i}>
                <b>0{i}</b>
                <p>{t('step' + i)}</p>
              </div>
            ))}
          </div>
        </section>
        <div id="conditions" style={{ minHeight: 1 }} ref={section}>
          {visible && (
            <Suspense fallback={<div className="skeleton" aria-hidden="true" />}>
              <Explore />
            </Suspense>
          )}
        </div>
        <section id="faq" className="stack">
          <h2>{t('faq')}</h2>
          {[1, 2, 3].map((i) => (
            <details className="panel" key={i}>
              <summary>{t('faqQ' + i)}</summary>
              <p>{t('faqA' + i)}</p>
            </details>
          ))}
        </section>
        <Install />
        <footer id="about" className="stack">
          <h2>{t('about')}</h2>
          <p>{t('diploma')}</p>
          <p>{t('emergency')}</p>
          <div className="row spread">
            <a href="https://github.com/to1enbekov/AlaTau">GitHub ↗</a>
          </div>
          <small>© OpenStreetMap contributors · Mapzen / AWS Terrain Tiles</small>
        </footer>
      </div>
    </main>
  )
}
