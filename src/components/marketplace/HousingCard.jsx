import { marketText, priceLocale } from '../../marketText'
import { useFavorites } from '../../context/FavoritesContext'

export default function HousingCard({ housing, onClick }) {
  const { toggleFavorite, isFavorite } = useFavorites()
  const fav = isFavorite(housing.id)

  return (
    <div
      onClick={onClick}
      className="rounded-2xl overflow-hidden cursor-pointer active:scale-[0.98] transition-transform"
      style={{ background: 'var(--color-card)', boxShadow: 'var(--shadow-card)' }}
    >
      {/* Картинка */}
      <div className="relative">
        <img src={housing.image} alt={housing.title} className="w-full h-40 object-cover block" />

        {/* Рейтинг */}
        <div
          className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 rounded-lg"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--color-star)" stroke="none">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span className="text-white text-xs font-bold">{housing.rating}</span>
        </div>

        {/* Сердечко */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            toggleFavorite(housing.id)
          }}
          className="absolute top-3 right-3 w-11 h-11 rounded-full flex items-center justify-center border-none cursor-pointer active:scale-90 transition-transform"
          style={{ background: 'rgba(255,255,255,0.35)', backdropFilter: 'blur(8px)' }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={fav ? 'var(--color-danger)' : 'none'}
            stroke={fav ? 'var(--color-danger)' : 'white'}
            strokeWidth="2"
          >
            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
          </svg>
        </button>
      </div>

      {/* Контент */}
      <div className="p-4">
        <h3 className="font-bold text-[15px] leading-tight" style={{ color: 'var(--color-text)' }}>
          {housing.title}
        </h3>

        {housing.location && (
          <div className="flex items-center gap-1 mt-1">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-text-secondary)"
              strokeWidth="2"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              {housing.location}
            </span>
          </div>
        )}

        {(housing.amenities || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {housing.amenities.slice(0, 3).map((a) => (
              <span
                key={a}
                className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}
              >
                {a}
              </span>
            ))}
            {housing.amenities.length > 3 && (
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}
              >
                +{housing.amenities.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>
              {housing.price.toLocaleString(priceLocale())} {marketText('тг')}
            </span>
            <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              {' '}
              /{housing.priceUnit}
            </span>
          </div>
          <button
            className="text-[13px] font-semibold px-5 min-h-[44px] rounded-full border-none cursor-pointer active:scale-[0.97] transition-transform text-[color:var(--on-primary)]"
            style={{ background: 'var(--color-primary)' }}
          >
            {marketText('Забронировать')}
          </button>
        </div>
      </div>
    </div>
  )
}
