import { Segments } from './Widgets'
import { appOrigin } from './links'
import { native, deadlines } from './native'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { purge } from './outbox'
import { useTrail, remote, attempt, unwrap, notify, uid } from './state'
import { refresh } from './refresh'
function Notifications() {
  const { t } = useTranslation()
  const [enabled, change] = useState(false)
  useEffect(() => {
    let closed = false
    async function read() {
      if (native) {
        const { LocalNotifications } = await import('@capacitor/local-notifications')
        return (await LocalNotifications.checkPermissions()).display === 'granted'
      }
      const reg = await navigator.serviceWorker?.getRegistration()
      return !!(await reg?.pushManager?.getSubscription())
    }
    read()
      .then((on) => {
        if (!closed) change(on)
      })
      .catch(() => {})
    return () => {
      closed = true
    }
  }, [])
  if (
    /iPhone|iPad/.test(navigator.userAgent) &&
    !navigator.standalone &&
    !matchMedia('(display-mode: standalone)').matches
  )
    return <small>{t('iosPush')}</small>
  async function toggle() {
    if (native) {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      if ((await LocalNotifications.requestPermissions()).display !== 'granted')
        throw Error(t('needPermission'))
      window.dispatchEvent(new Event('reminders'))
      change(true)
      return
    }
    if (!('PushManager' in window) || !navigator.serviceWorker || !('Notification' in window))
      throw Error(t('pushError'))
    if (!enabled && (await Notification.requestPermission()) !== 'granted') throw Error(t('needPermission'))
    const sw = await navigator.serviceWorker.ready
    const db = remote()
    let sub = await sw.pushManager.getSubscription()
    if (enabled && sub) {
      await unwrap(db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
      await sub.unsubscribe()
      change(false)
      return
    }
    const { data } = await db.functions.invoke('notify', { method: 'GET' })
    if (!data?.key) throw Error(t('pushError'))
    sub ||= await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.key })
    try {
      await unwrap(
        db
          .from('push_subscriptions')
          .upsert(
            { user_id: uid(), subscription: sub.toJSON(), endpoint: sub.endpoint },
            { onConflict: 'endpoint' },
          ),
      )
    } catch (e) {
      await sub.unsubscribe()
      throw e
    }
    change(true)
    notify('Web Push ✓')
  }
  return (
    <button className="btn" disabled={native && enabled} onClick={() => attempt(toggle)}>
      {enabled ? (native ? t('localEnabled') : t('disablePush')) : t('push')}
    </button>
  )
}
async function logout() {
  const db = remote()
  const reg = await navigator.serviceWorker?.getRegistration()
  const sub = await reg?.pushManager?.getSubscription()
  if (sub) {
    await unwrap(db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
    await sub.unsubscribe()
  }
  await deadlines([])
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
          <Segments
            title={t('experience')}
            items={['low', 'medium', 'high'].map((k, i) => [i, t(k)])}
            value={s.profile.experience ?? 1}
            onChange={(experience) =>
              attempt(async () => {
                await unwrap(db.from('hiking_preferences').upsert({ user_id: uid(), experience }))
                await refresh()
              })
            }
          />
        </label>
        <Notifications />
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
