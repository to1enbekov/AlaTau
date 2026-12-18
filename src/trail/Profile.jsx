import { dateTime, dateOnly, measure } from '../trail/format'
import { appOrigin } from './links'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { remove, pending } from './outbox'
import Controls from '../Controls'
import { useTrail, remote, attempt, unwrap, uid, demoMode } from './state'
import { useAuth } from '../context/AuthContext'
import { Telegram, Personal } from './Account'
import { byId } from './tracks'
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
        options: { emailRedirectTo: appOrigin + '/app/profile' + location.search },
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
      <button className="btn primary" onClick={() => demoMode(!s.demo)}>
        {t(s.demo ? 'exitDemo' : 'demo')}
      </button>
      {!db ? (
        <small>{t(s.demo ? 'demoOnly' : 'guest')}</small>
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
      <section className="panel stack">
        <h2>{t('settings')}</h2>
        <label className="row spread">
          {t('theme')}
          <select
            defaultValue={localStorage.getItem('theme') || 'auto'}
            onChange={(e) => {
              localStorage.setItem('theme', e.target.value)
              window.dispatchEvent(new Event('theme'))
            }}
          >
            {['auto', 'light', 'dark'].map((k) => (
              <option value={k} key={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
        <label className="row spread">
          GPS
          <select
            defaultValue={localStorage.getItem('gpsInterval') || 15}
            onChange={(e) => localStorage.setItem('gpsInterval', e.target.value)}
          >
            {[15, 30, 60, 120].map((n) => (
              <option key={n} value={n}>
                {measure(n, 's')}
              </option>
            ))}
          </select>
        </label>
        {s.updated && (
          <small>
            {t('sync')} · {dateTime(s.updated)}
          </small>
        )}
      </section>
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
      <details className="panel">
        <summary>{t('history')}</summary>
        {s.groups.map((g) => (
          <p key={g.id}>
            {g.title} · {byId(g.track).title} · {dateOnly(g.starts_at)}
          </p>
        ))}
      </details>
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
