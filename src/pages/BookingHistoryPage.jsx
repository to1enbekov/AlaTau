import { marketText, priceLocale } from '../marketText'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Tent } from 'lucide-react'
import NavBar from '../ui/NavBar'
import { useAuth } from '../context/AuthContext'
import { getTrips } from '../services/trips'
const statuses = {
  draft: ['Не оплачено', 'wait'],
  pending: ['Ожидает', 'wait'],
  confirmed: ['Подтверждено', 'ok'],
  completed: ['Завершено', ''],
  cancelled: ['Отменено', 'bad'],
}
function Trip({ trip }) {
  const [label, tone] = statuses[trip.status] || statuses.pending
  return (
    <Link className="listRow" to={'/trip/' + trip.id}>
      <span className="rowText">
        <b>{trip.routeTitle}</b>
        <small>{[trip.date, ...trip.services.map(marketText)].join(' · ')}</small>
      </span>
      <span className="rowValue">
        <span className={'pill ' + tone}>{marketText(label)}</span>
        <small className="block mt-1">
          {trip.totalPrice.toLocaleString(priceLocale())} {marketText('тг')}
        </small>
      </span>
    </Link>
  )
}
export default function BookingHistoryPage() {
  const { t } = useTranslation(),
    { user, loading: signingIn } = useAuth(),
    [trips, set] = useState(null),
    [failed, fail] = useState(false)
  const id = user?.id
  useEffect(() => {
    if (!id) return
    let live = true
    getTrips(id)
      .then((rows) => {
        if (live) set(rows)
      })
      .catch(() => {
        if (live) fail(true)
      })
    return () => {
      live = false
    }
  }, [id])
  return (
    <main className="page stack">
      <NavBar title={t('bookings')} />
      {signingIn || (id && !trips && !failed) ? (
        <p role="status" className="empty">
          {t('feedLoading')}
        </p>
      ) : trips?.length ? (
        <>
          <div className="list">
            {trips.map((trip) => (
              <Trip key={trip.id} trip={trip} />
            ))}
          </div>
          <small className="listNote">{t('catalogNote')}</small>
        </>
      ) : (
        <div className="empty">
          <Tent size={44} strokeWidth={1.4} />
          <b>{failed ? t('loadError') : marketText('Нет бронирований')}</b>
          <span>{id ? marketText('Здесь появится история ваших аренд и покупок') : t('signToSee')}</span>
          <Link className="btn primary" to={id ? '/marketplace' : '/app/profile'}>
            {t(id ? 'services' : 'login')}
          </Link>
        </div>
      )}
    </main>
  )
}
