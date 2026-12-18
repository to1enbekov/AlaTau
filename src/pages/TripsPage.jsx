import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Board, TrailFeed, Publish } from '../trail/Community'
import { useTrail } from '../trail/state'
export default function TripsPage() {
  const { t } = useTranslation(),
    s = useTrail()
  return (
    <main className="page stack">
      <div className="row spread">
        <Link to="/app/routes">← {t('routes')}</Link>
        <a className="btn tint" href="#feed">
          {t('feedTitle')}
        </a>
      </div>
      <Board />
      {s.groups
        .filter((g) => g.returned_at)
        .map((g) => (
          <Publish key={g.id} hike={g} />
        ))}
      <TrailFeed />
    </main>
  )
}
