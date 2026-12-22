import { useTranslation } from 'react-i18next'
import { Board, TrailFeed, Publish } from '../trail/Community'
import NavBar from '../ui/NavBar'
import { useTrail } from '../trail/state'
export default function TripsPage() {
  const { t } = useTranslation(),
    s = useTrail()
  return (
    <main className="page stack">
      <NavBar title={t('findPeople')} back="/app/routes" />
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
