import { Segments } from './Widgets'
import { Bell, HeartPulse, LogOut, Phone, Star } from 'lucide-react'
import { List, Row, Fold } from '../ui/List'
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
    return <Row icon={Bell} tone="red" title={t('push')} detail={t('iosPush')} />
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
    <Row
      icon={Bell}
      tone="red"
      title={enabled ? (native ? t('localEnabled') : t('disablePush')) : t('push')}
      disabled={native && enabled}
      onClick={() => attempt(toggle)}
    />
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
export function Logout() {
  const { t } = useTranslation()
  return (
    <List>
      <Row icon={LogOut} title={t('logout')} danger onClick={() => attempt(logout)} />
    </List>
  )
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
      <List title={t('safetyData')} note={t('privacy')}>
        <div className="listRow wrapRow">
          <span className="rowIcon orange">
            <Star size={18} />
          </span>
          <span className="rowText">{t('experience')}</span>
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
        </div>
        <Fold icon={HeartPulse} tone="red" title={t('med')} value={s.medical.blood}>
          <form
            className="stack"
            onSubmit={(e) => attempt(() => save(e, 'medical_info'))}
            key={JSON.stringify(s.medical)}
          >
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
            <button className="btn tint">{t('save')}</button>
          </form>
        </Fold>
        <Fold icon={Phone} tone="green" title={t('contacts')} value={s.contacts.length}>
          <div className="stack">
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
              <input name="name" placeholder={t('name')} aria-label={t('name')} required maxLength="80" />
              <input
                name="phone"
                placeholder={t('phone')}
                aria-label={t('phone')}
                type="tel"
                pattern="[+]?[0-9]{7,15}"
                required
              />
              <button className="btn tint">{t('save')}</button>
            </form>
          </div>
        </Fold>
        <Notifications />
      </List>
    </>
  )
}
