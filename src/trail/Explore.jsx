import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import { useTrail, remote } from './state'
import { refresh } from './refresh'
import Topo from './Topo'
import { tracks } from './tracks'
import Guide from './Guide'
import { active } from './hazards'
import './map.css'
export default function Explore() {
  const s = useTrail(),
    { t } = useTranslation()
  useEffect(() => {
    if (!remote()) return
    const run = () => refresh().catch(() => {})
    run()
    const timer = setInterval(run, 60000)
    return () => clearInterval(timer)
  }, [])
  const reports = s.reports.filter((r) => r.status === 'confirmed' && active(r))
  return (
    <section className="explore">
      <article className="panel stack">
        <h2>
          {t('confirmed')} · {reports.length}
        </h2>
        <div className="mini">
          <Topo track={tracks[0]} reports={reports} layers={{ hazards: true, routes: true }} />
        </div>
        <small>
          {!s.updated ? t('noFeed') : !reports.length ? t('noReports') : new Date(s.updated).toLocaleString()}
        </small>
      </article>
      <article className="panel">
        <Guide preview />
      </article>
    </section>
  )
}
