import { dateTime } from '../trail/format'
import { useTranslation } from 'react-i18next'
import Sync from './Sync'
import { AuthProvider } from '../context/AuthContext.jsx'
import { useTrail, remote } from './state'
import Topo from './Topo'
import { byId } from './tracks'
import Guide from './Guide'
import { active } from './hazards'
import './map.css'
export default function Explore() {
  const s = useTrail(),
    { t } = useTranslation()
  const reports = s.reports.filter((r) => active(r, s.demoTime))
  return (
    <section className="explore">
      <AuthProvider>
        <Sync />
      </AuthProvider>
      <article className="panel stack">
        <h2>{reports.length ? t('hazards') + ' · ' + reports.length : t('hazards')}</h2>
        <div className="mini">
          <Topo
            track={byId(s.trackId)}
            reports={reports}
            layers={{ hazards: true, routes: true, coverage: true }}
          />
        </div>
        <small>
          {reports.some((p) => p.example)
            ? t('examples')
            : !reports.length
              ? remote() && !s.updated && s.network
                ? t('feedLoading')
                : t('noReports')
              : s.updated && dateTime(s.updated)}
        </small>
      </article>
      <article className="panel">
        <Guide preview />
      </article>
    </section>
  )
}
