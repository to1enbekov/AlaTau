import i18n from '../i18n'
import { appOrigin } from './links'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { purge } from './outbox'
import { useTrail, remote, attempt, unwrap, notify, uid } from './state'
import { refresh } from './refresh'
export function Telegram({ link }) {
  const host = useRef()
  useEffect(() => {
    window.onTelegramAuth = (widget) =>
      attempt(async () => {
        const { data, error } = await remote().functions.invoke('telegram-auth', { body: { widget, link } })
        if (error) throw error
        if (data.session) await remote().auth.setSession(data.session)
        if (data.linked) notify('Telegram ✓')
      })
    const script = document.createElement('script')
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.async = true
    Object.assign(script.dataset, {
      telegramLogin: 'aalatau_bot',
      size: 'large',
      onauth: 'onTelegramAuth(user)',
      requestAccess: 'write',
    })
    const target = host.current
    target.append(script)
    return () => {
      target.replaceChildren()
      delete window.onTelegramAuth
    }
  }, [link])
  return <div ref={host} />
}
async function push() {
  const db = remote(),
    { data } = await db.functions.invoke('telegram-auth', { body: { vapid: true } })
  if (
    !data?.key ||
    !('PushManager' in window) ||
    !navigator.serviceWorker ||
    window.Capacitor?.isNativePlatform?.()
  )
    throw Error(i18n.t('pushError'))
  const sw = await navigator.serviceWorker.ready
  const sub =
    (await sw.pushManager.getSubscription()) ||
    (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.key }))
  await unwrap(
    db
      .from('push_subscriptions')
      .upsert(
        { user_id: uid(), subscription: sub.toJSON(), endpoint: sub.endpoint },
        { onConflict: 'endpoint' },
      ),
  )
  notify('Web Push ✓')
}
async function logout() {
  const db = remote()
  const reg = await navigator.serviceWorker?.getRegistration()
  const sub = await reg?.pushManager?.getSubscription()
  if (sub) {
    await unwrap(db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
    await sub.unsubscribe()
  }
  await purge(uid())
  await db.auth.signOut()
  location.replace('/')
}
export function Personal() {
  const { t } = useTranslation(),
    s = useTrail(),
    db = remote(),
    [params, query] = useSearchParams(),
    [invite, share] = useState('')
  const code = params.get('contact') || sessionStorage.getItem('contact')
  async function save(e, table) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    if (table === 'emergency_contacts') await unwrap(db.from(table).insert(data))
    else await unwrap(db.from(table).upsert({ ...data, user_id: uid() }))
    e.target.reset()
    await refresh()
    notify(t('posted'))
  }
  return (
    <>
      {code && (
        <button
          className="btn primary"
          onClick={() =>
            attempt(async () => {
              const ok = await unwrap(db.rpc('accept_contact', { code }))
              if (!ok) throw Error(t('invalidLink'))
              sessionStorage.removeItem('contact')
              query({})
              notify('✓')
            })
          }
        >
          {t('consent')}
        </button>
      )}
      <section className="panel stack">
        <h2>
          {t('trust')} · {s.profile.score ?? 50}/100
        </h2>
        <label>
          {t('experience')}{' '}
          <select
            value={s.profile.experience ?? 1}
            onChange={(e) =>
              attempt(async () => {
                await unwrap(
                  db.from('hiking_preferences').upsert({ user_id: uid(), experience: +e.target.value }),
                )
                await refresh()
              })
            }
          >
            {['low', 'medium', 'high'].map((k, i) => (
              <option key={k} value={i}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => attempt(push)}>
          {t('push')}
        </button>
        <label className="row spread">
          Telegram
          <input
            type="checkbox"
            checked={!!s.profile.telegram}
            onChange={(e) =>
              attempt(async () => {
                await unwrap(
                  db.from('hiking_preferences').upsert({ user_id: uid(), telegram: e.target.checked }),
                )
                await refresh()
              })
            }
          />
        </label>
      </section>
      <form
        className="panel stack"
        onSubmit={(e) => attempt(() => save(e, 'medical_info'))}
        key={JSON.stringify(s.medical)}
      >
        <h2>{t('med')}</h2>
        <small>{t('privacy')}</small>
        {['blood', 'allergies'].map((k) => (
          <input
            name={k}
            key={k}
            maxLength="300"
            placeholder={t(k)}
            aria-label={t(k)}
            defaultValue={s.medical[k] || ''}
          />
        ))}
        <button className="btn">{t('save')}</button>
      </form>
      <section className="panel stack">
        <h2>{t('contacts')}</h2>
        {s.contacts.map((c) => (
          <div className="stack" key={c.id}>
            <p>
              {c.name} · {c.phone} {c.contact_id ? '✓' : ''}
            </p>
            {!c.contact_id && (
              <button
                className="btn tint"
                onClick={() =>
                  attempt(async () => {
                    const old = await unwrap(
                      db.from('contact_invites').select('*').eq('contact', c.id).maybeSingle(),
                    )
                    if (old) await unwrap(db.from('contact_invites').delete().eq('id', old.id))
                    const { id } = await unwrap(
                      db.from('contact_invites').insert({ contact: c.id }).select().single(),
                    )
                    const url = appOrigin + '/app/profile?contact=' + id
                    share(url)
                    if (navigator.share) await navigator.share({ url })
                  })
                }
              >
                {t('linkContact')}
              </button>
            )}
            <button
              className="btn"
              onClick={() =>
                attempt(async () => {
                  await unwrap(db.from('emergency_contacts').delete().eq('id', c.id))
                  await refresh()
                })
              }
            >
              {t('remove')}
            </button>
          </div>
        ))}
        {invite && <input readOnly value={invite} onClick={(e) => e.target.select()} />}
        <form className="stack" onSubmit={(e) => attempt(() => save(e, 'emergency_contacts'))}>
          <input name="name" placeholder={t('name')} required maxLength="80" />
          <input name="phone" placeholder={t('phone')} type="tel" pattern="[+]?[0-9]{7,15}" required />
          <button className="btn">{t('save')}</button>
        </form>
      </section>
      <button className="btn" onClick={() => attempt(logout)}>
        {t('logout')}
      </button>
    </>
  )
}
