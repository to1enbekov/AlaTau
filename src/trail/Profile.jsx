import { Publish } from './Community'
import { ProfileCards, GuestDetails, Preferences } from './ProfileCards'
import { dateTime } from '../trail/format'
import EmailLogin from './EmailLogin'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { remove, pending } from './outbox'
import Controls from '../Controls'
import { useTrail, remote, attempt, uid, demoMode } from './state'
import { useAuth } from '../context/AuthContext'
import { Personal } from './Account'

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
      {db && !user && !loading && <EmailLogin params={params} />}
      <ProfileCards user={user} accountLabel={accountLabel} />
      {location.pathname.endsWith('/native') && !user && <p role="alert">{t('authRetry')}</p>}
      {s.groups
        .filter((g) => g.returned_at)
        .map((g) => (
          <Publish key={g.id} hike={g} />
        ))}
      <button className="btn primary" onClick={() => demoMode(!s.demo)}>
        {t(s.demo ? 'exitDemo' : 'demo')}
      </button>
      {!db ? (
        <GuestDetails />
      ) : (
        <>
          {user && join && (
            <Link className="btn tint" to={'/app/group?join=' + encodeURIComponent(join)}>
              {t('join')}
            </Link>
          )}
          {user && <Personal />}
        </>
      )}
      <Preferences />
      {s.updated && (
        <small>
          {t('sync')} · {dateTime(s.updated)}
        </small>
      )}
      {s.queue.map((q) => (
        <button
          key={q.key}
          className="btn"
          onClick={() =>
            attempt(async () => {
              if (confirm(t('remove') + '?')) {
                await remove(q.key)
                if (!(await pending(uid())).length) location.reload()
              }
            })
          }
        >
          {t(q.failed ? 'failed' : 'pending')} ·{' '}
          {t(
            {
              report: 'report',
              checkins: 'checks',
              group_messages: 'chat',
              sos_events: 'sos',
              cancel: 'cancel',
              vote: 'confirmed',
            }[q.type] || 'savedQueue',
          )}{' '}
          · {q.failed || q.attempts} · {t('remove')}
        </button>
      ))}
      <Link className="btn" to="/profile">
        {t('profile')} · {t('settings')}
      </Link>
      <Link className="btn" to="/challenges">
        {t('achieve')}
      </Link>
      {(s.role || s.demo) && (
        <Link className="btn" to="/admin">
          {t('moderator')}
        </Link>
      )}
      <Link className="btn" to="/">
        AlaTau
      </Link>
    </main>
  )
}
