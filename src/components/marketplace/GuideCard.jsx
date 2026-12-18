import { marketText, priceLocale } from '../../marketText'
import { useFavorites } from '../../context/FavoritesContext'

export default function GuideCard({ guide, onClick }) {
  const { toggleFavorite, isFavorite } = useFavorites()
  const fav = isFavorite(guide.id)

  return (
    <div onClick={onClick} className="rounded-2xl p-4 cursor-pointer active:scale-[0.98] transition-transform" style={{ background: 'var(--color-card)', boxShadow: 'var(--shadow-card)' }}>
      <div className="flex gap-3 items-start">
        <img src={guide.avatar} alt={guide.name} className="w-12 h-12 rounded-full object-cover flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-[15px] truncate" style={{ color: 'var(--color-text)' }}>{guide.name}</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{guide.specialization} • {guide.experience}</p>
          {(guide.languages || []).length > 0 && (
            <div className="flex items-center gap-1 mt-1">
              {guide.languages.slice(0, 2).map(lang => (
                <span key={lang} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}>{lang}</span>
              ))}
              {guide.languages.length > 2 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}>+{guide.languages.length - 2}</span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg" style={{ background: 'var(--color-primary)' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--color-white)" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
            <span className="text-xs font-bold text-white">{guide.rating}</span>
          </div>
          <button
            onClick={e => { e.stopPropagation(); toggleFavorite(guide.id) }}
            className="w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer active:scale-90 transition-transform"
            style={{ background: 'var(--color-bg-secondary)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24"
              fill={fav ? 'var(--color-danger)' : 'none'}
              stroke={fav ? 'var(--color-danger)' : 'var(--color-text-secondary)'}
              strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4">
        <div>
          <span className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>{guide.price.toLocaleString(priceLocale())} {marketText('тг')}</span>
          <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}> {marketText('/день')}</span>
        </div>
        <button className="text-[13px] font-semibold px-5 py-2.5 rounded-full border-none cursor-pointer active:scale-[0.97] transition-transform" style={{ background: 'var(--color-primary)', color: 'var(--color-white)' }}>
          {marketText('Выбрать')}
        </button>
      </div>
    </div>
  )
}
