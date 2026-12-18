import { measure } from '../trail/format'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Heart, ChevronLeft } from 'lucide-react'
import { useFavorites } from '../context/FavoritesContext'
import { findRoutes } from '../services/routes'
import { oldIds } from '../data/routes'
import { selectTrack } from '../trail/state'
export default function RoutesPage() {
  const { t } = useTranslation(),
    { isFavorite, toggleFavorite } = useFavorites()
  const [q, search] = useState(''),
    [level, filter] = useState(0),
    [fav, only] = useState(false)
  const list = findRoutes(q, level).filter((r) => !fav || isFavorite(oldIds[r.id] || r.id))
  return (
    <main className="page stack">
      <div className="row spread">
        <Link className="icon" to="/app/routes" aria-label={t('routes')}>
          <ChevronLeft />
        </Link>
        <h2>{t('catalog')}</h2>
        <button
          aria-label={t('favourites')}
          aria-pressed={fav}
          className={'icon ' + (fav ? 'tint' : '')}
          onClick={() => only(!fav)}
        >
          <Heart />
        </button>
      </div>
      <input
        type="search"
        value={q}
        placeholder={t('searchTrail')}
        aria-label={t('searchTrail')}
        onChange={(e) => search(e.target.value)}
      />
      <div className="chips">
        {['everyRoute', 'easyTrail', 'midTrail', 'hardTrail'].map((k, i) => (
          <button className={'btn ' + (level === i ? 'tint' : '')} key={k} onClick={() => filter(i)}>
            {t(k)}
          </button>
        ))}
      </div>
      {!list.length && <p>{t('emptySearch')}</p>}
      {list.map((r) => {
        const id = oldIds[r.id] || r.id
        return (
          <article key={r.id} className="trailCard">
            <Link to="/app/routes" onClick={() => selectTrack(r.id)}>
              <img src={r.image} alt="" />
              <div>
                <h2>{r.title}</h2>
                <span>
                  {measure(r.meters / 1000, 'km')} · ↑ {measure(r.ascent, 'm')} · ↓ {measure(r.descent, 'm')}{' '}
                  · {measure(r.hours, 'h')}
                </span>
              </div>
            </Link>
            <button
              className="icon glass"
              onClick={() => toggleFavorite(id)}
              aria-label={t('favourites') + ' · ' + r.title}
              aria-pressed={isFavorite(id)}
            >
              <Heart fill={isFavorite(id) ? 'currentColor' : 'none'} />
            </button>
          </article>
        )
      })}
      {!fav && !level && (!q || t('passMissing').toLowerCase().includes(q.toLowerCase())) && (
        <p className="panel">{t('passMissing')}</p>
      )}
    </main>
  )
}
