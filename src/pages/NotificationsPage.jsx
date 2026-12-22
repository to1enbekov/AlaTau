import { marketText } from '../marketText'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Bell, BellOff, CircleCheck, CircleX, CreditCard, Medal } from 'lucide-react'
import NavBar from '../ui/NavBar'
import { List, Row } from '../ui/List'
import { useAuth } from '../context/AuthContext'
import { getNotifications, markAsRead, markAllAsRead } from '../services/notifications'
const kinds = {
  booking_confirmed: [CircleCheck, 'green'],
  booking_cancelled: [CircleX, 'red'],
  payment_received: [CreditCard, 'blue'],
  challenge_completed: [Medal, 'orange'],
  new_achievement: [Medal, 'orange'],
}
export default function NotificationsPage() {
  const { t } = useTranslation(),
    { user, loading: signingIn } = useAuth(),
    [rows, set] = useState(null),
    [failed, fail] = useState(false)
  const id = user?.id
  useEffect(() => {
    if (!id) return
    let live = true
    getNotifications(id)
      .then((list) => {
        if (live) set(list)
      })
      .catch(() => {
        if (live) fail(true)
      })
    return () => {
      live = false
    }
  }, [id])
  const unread = rows?.filter((n) => !n.isRead).length || 0
  function read(n) {
    if (n.isRead) return
    set((old) => old.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)))
    markAsRead(n.id).catch(() => {})
  }
  return (
    <main className="page stack">
      <NavBar
        title={t('notifications')}
        subtitle={unread ? unread + ' ' + marketText('непрочитанных') : null}
        action={
          unread > 0 && (
            <button
              type="button"
              onClick={() => {
                set((old) => old.map((n) => ({ ...n, isRead: true })))
                markAllAsRead(id).catch(() => {})
              }}
            >
              {marketText('Прочитать все')}
            </button>
          )
        }
      />
      {signingIn || (id && !rows && !failed) ? (
        <p role="status" className="empty">
          {t('feedLoading')}
        </p>
      ) : rows?.length ? (
        <List>
          {rows.map((n) => {
            const [icon, tone] = kinds[n.type] || [Bell, '']
            return (
              <Row
                key={n.id}
                icon={icon}
                tone={n.isRead ? '' : tone}
                title={n.isRead ? n.title : <b>{n.title}</b>}
                detail={n.message + ' · ' + n.timeAgo}
                onClick={() => read(n)}
              />
            )
          })}
        </List>
      ) : (
        <div className="empty">
          <BellOff size={44} strokeWidth={1.4} />
          <b>{failed ? t('loadError') : marketText('Нет уведомлений')}</b>
          <span>{t(id ? 'safetyPush' : 'signToSee')}</span>
          {!id && (
            <Link className="btn primary" to="/app/profile">
              {t('login')}
            </Link>
          )}
        </div>
      )}
    </main>
  )
}
