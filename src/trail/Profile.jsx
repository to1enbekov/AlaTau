import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, Compass, Info, Leaf, Play, ShieldCheck, Store, Ticket, UserPen } from 'lucide-react'
import { Publish } from './Community'
import { Person, History, GuestDetails, Preferences } from './ProfileCards'
import { dateTime } from './format'
import EmailLogin from './EmailLogin'
import { remove, pending } from './outbox'
import Controls from '../Controls'
import { List, Row } from '../ui/List'
import { useTrail, remote, attempt, uid, demoMode, set } from './state'
import { useAuth } from '../context/AuthContext'
import { Personal, Logout } from './Account'
const queued = {
  report: 'report',
  checkins: 'checks',
  group_messages: 'chat',
  sos_events: 'sos',
  cancel: 'cancel',
  vote: 'confirmed',
}
function Queue({ rows }) {
  const { t } = useTranslation()
  async function drop(row) {
    if (!confirm(t('remove') + '?')) return
    await remove(row.key)
    set({ queue: await pending(uid()) })
  }
  return (
    <List title={t('savedQueue')}>
      {rows.map((q) => (
        <Row
          key={q.key}
          title={t(queued[q.type] || 'savedQueue')}
          detail={q.failed ? t('failed') + ' · ' + q.failed : t('pending')}
          value={t('remove')}
          onClick={() => attempt(() => drop(q))}
        />
      ))}
    </List>
  )
}
export default function Profile() {
  const { t } = useTranslation(),
    { user, accountLabel, loading } = useAuth(),
    s = useTrail(),
    db = remote(),
    [params] = useSearchParams()
  const join = params.get('join') || sessionStorage.getItem('join')
  return (
    <main className="page stack">
      <div className="row spread">
        <h1>{t('profile')}</h1>
        <Controls />
      </div>
      <Person user={user} accountLabel={accountLabel} />
      {db && !user && !loading && <EmailLogin params={params} />}
      {location.pathname.endsWith('/native') && !user && <p role="alert">{t('authRetry')}</p>}
      {db && user && join && (
        <Link className="btn primary" to={'/app/group?join=' + encodeURIComponent(join)}>
          {t('join')}
        </Link>
      )}
      {s.queue.length > 0 && <Queue rows={s.queue} />}
      {!db ? <GuestDetails /> : user && <Personal />}
      <History />
      {s.groups
        .filter((g) => g.returned_at)
        .map((g) => (
          <Publish key={g.id} hike={g} />
        ))}
      <List title={t('myThings')}>
        {db && user && <Row icon={UserPen} tone="blue" title={t('editProfile')} to="/settings" />}
        <Row icon={Compass} tone="green" title={t('findPeople')} to="/trips" />
        <Row icon={Ticket} tone="orange" title={t('bookings')} to="/booking-history" />
        <Row icon={Bell} tone="red" title={t('notifications')} to="/notifications" />
        <Row icon={Leaf} tone="green" title={t('achieve')} to="/challenges" />
        {user?.is_seller && <Row icon={Store} tone="purple" title={t('sellerCabinet')} to="/seller" />}
        {(s.role || s.demo) && <Row icon={ShieldCheck} tone="blue" title={t('moderator')} to="/admin" />}
      </List>
      <Preferences />
      <List
        title="AlaTau"
        note={'v' + __APP_VERSION__ + (s.updated ? ' · ' + t('sync') + ' · ' + dateTime(s.updated) : '')}
      >
        <Row
          icon={Play}
          tone="purple"
          title={t(s.demo ? 'exitDemo' : 'demo')}
          detail={s.demo ? null : t('demoHint')}
          onClick={() => demoMode(!s.demo)}
        />
        <Row icon={Info} title={t('about')} to="/" />
      </List>
      {db && user && <Logout />}
    </main>
  )
}
