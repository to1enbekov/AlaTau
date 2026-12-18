import { Publish } from './Community'
import { ProfileCards, GuestDetails, Preferences } from './ProfileCards'
import { dateTime } from '../trail/format'
import { appOrigin } from './links'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { remove, pending } from './outbox'
import Controls from '../Controls'
import { useTrail, remote, attempt, unwrap, uid, demoMode } from './state'
import { useAuth } from '../context/AuthContext'
import { Telegram, Personal } from './Account'

export default function Profile() {
  const { t } = useTranslation(),
    { user } = useAuth(),
    s = useTrail(),
    db = remote(),
    [params] = useSearchParams()
  const [notice, change] = useState(''),
    join = params.get('join') || sessionStorage.getItem('join')
  async function sign(e) {
    e.preventDefault()
    if (params.get('contact')) sessionStorage.setItem('contact', params.get('contact'))
    if (params.get('join')) sessionStorage.setItem('join', params.get('join'))
    await unwrap(
      db.auth.signInWithOtp({
        email: e.target.email.value,
        options: {
          emailRedirectTo:
            appOrigin +
            '/app/profile' +
            (window.Capacitor?.isNativePlatform?.() ? '/native' : location.search),
        },
      }),
    )
    change(t('signed'))
  }
  return (
    <main className="page stack">
      <div className="row spread">
        <h1>{t('profile')}</h1>
        <Controls />
      </div>
      <ProfileCards user={user} />
      {(params.get('auth') === 'expired' || location.pathname.endsWith('/native')) && !user && (
        <p role="alert">{t('authRetry')}</p>
      )}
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
          {!user ? (
            <form className="panel stack" onSubmit={(e) => attempt(() => sign(e))}>
              <input type="email" name="email" required placeholder="Email" />
              <button className="btn tint">{t('login')}</button>
              {notice}
            </form>
          ) : (
            <Personal />
          )}
          <details className="panel">
            <summary>{t('link')}</summary>
            <Telegram link={!!user} />
          </details>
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
