import { marketText, priceLocale } from '../../marketText'
import { Avatar } from '../../trail/Markers'
import { useFavorites } from '../../context/FavoritesContext'

export default function GuideCard({ guide, onClick }) {
  const { toggleFavorite, isFavorite } = useFavorites()
  const fav = isFavorite(guide.id)

  return (
    <div
      onClick={onClick}
      className="rounded-2xl p-4 cursor-pointer active:scale-[0.98] transition-transform"
      style={{ background: 'var(--color-card)', boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex gap-3 items-start">
        <Avatar name={guide.name} status="plain" />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-[15px] truncate" style={{ color: 'var(--color-text)' }}>
            {guide.name}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
            {guide.specialization} • {guide.experience}
          </p>
          {(guide.languages || []).length > 0 && (
            <div className="flex items-center gap-1 mt-1">
              {guide.languages.slice(0, 2).map((lang) => (
                <span
                  key={lang}
                  className="text-[10px] px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}
                >
                  {lang}
                </span>
              ))}
              {guide.languages.length > 2 && (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}
                >
                  +{guide.languages.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleFavorite(guide.id)
            }}
            aria-label={marketText('Избранное') + ' · ' + guide.name}
            aria-pressed={fav}
            className="w-11 h-11 rounded-full flex items-center justify-center border-none cursor-pointer active:scale-90 transition-transform"
            style={{ background: 'var(--color-bg-secondary)' }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={fav ? 'var(--color-danger)' : 'none'}
              stroke={fav ? 'var(--color-danger)' : 'var(--color-text-secondary)'}
              strokeWidth="2"
            >
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4">
        <div>
          <span className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>
            {guide.price.toLocaleString(priceLocale())} {marketText('тг')}
          </span>
          <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            {' '}
            {marketText('/день')}
          </span>
        </div>
        <button
          className="text-[13px] font-semibold px-5 min-h-[44px] rounded-full border-none cursor-pointer active:scale-[0.97] transition-transform"
          style={{ background: 'var(--color-primary)', color: 'var(--on-primary)' }}
        >
          {marketText('Выбрать')}
        </button>
      </div>
    </div>
  )
}
