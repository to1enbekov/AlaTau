import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Header from '../landing/Header'
import Hero from '../landing/Hero'
import Features from '../landing/Features'
import RiskModel from '../landing/RiskModel'
import DemoStory from '../landing/DemoStory'
import Install from '../landing/Install'
import About, { Faq } from '../landing/About'
import '../landing/landing.css'
const Explore = lazy(() => import('../trail/Explore'))
// The live map and the assistant pull in Supabase, so they load only when the visitor gets near them.
function Live() {
  const { t } = useTranslation(),
    box = useRef(),
    [visible, reveal] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => e.isIntersecting && reveal(true), {
      root: box.current.closest('main'),
      rootMargin: '260px',
    })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])
  return (
    <section className="live" ref={box}>
      <h2>{t('liveTitle')}</h2>
      {visible && (
        <Suspense fallback={<div className="skeleton" aria-hidden="true" />}>
          <Explore />
        </Suspense>
      )}
    </section>
  )
}
export default function LandingPage() {
  const { t } = useTranslation(),
    scroll = useRef(0)
  useEffect(() => {
    if (location.hash === '#install') document.getElementById('install').scrollIntoView()
  }, [])
  return (
    <main className="landing" onScroll={(e) => (scroll.current = e.currentTarget.scrollTop)}>
      <Header />
      <Hero scroll={scroll} />
      <div className="sections">
        <section className="problem">
          <h2>{t('why')}</h2>
          <p>{t('problem')}</p>
        </section>
        <Features />
        <RiskModel />
        <section id="how" className="how">
          <h2>{t('how')}</h2>
          <ol className="steps">
            {[1, 2, 3, 4].map((i) => (
              <li key={i}>
                <b>{i}</b>
                <p>{t('step' + i)}</p>
              </li>
            ))}
          </ol>
        </section>
        <DemoStory />
        <Live />
        <Faq />
        <Install />
        <About />
      </div>
    </main>
  )
}
