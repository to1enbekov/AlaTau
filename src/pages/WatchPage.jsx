import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { LinkIcon, WifiOff } from 'lucide-react'
import Controls from '../Controls'
import WatchCard from '../trail/WatchCard'
import { clock } from '../trail/format'
import { hikeStatus } from '../trail/watch'
import { tokenFrom } from '../trail/watchStatus'
// Opened by a relative without an account. The address works like a key, so keep it out of search engines.
function useNoIndex() {
  useEffect(() => {
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(meta)
    return () => meta.remove()
  }, [])
}
function useStatus(token) {
  const [view, update] = useState({ data: undefined, at: null, offline: false })
  useEffect(() => {
    if (!token) return
    let live = true
    const load = () =>
      hikeStatus(token)
        .then((data) => live && update({ data, at: Date.now(), offline: false }))
        .catch(() => live && update((old) => ({ ...old, offline: true })))
    const wake = () => document.visibilityState === 'visible' && load()
    load()
    const timer = setInterval(wake, 30000)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', load)
    return () => {
      live = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', load)
    }
  }, [token])
  return token ? view : { data: null, at: null, offline: false }
}
function Empty({ icon: Icon, title, text }) {
  return (
    <div className="empty" role="status">
      <Icon size={44} strokeWidth={1.4} />
      <b>{title}</b>
      <span>{text}</span>
    </div>
  )
}
function Status({ token }) {
  const { t } = useTranslation(),
    { data, at, offline } = useStatus(token)
  if (data)
    return (
      <>
        {offline && (
          <p role="alert" className="panel danger">
            {t('watchStale', { time: clock(at) })}
          </p>
        )}
        <WatchCard data={data} time={at} />
        <small className="watchTime">{t('watchUpdated', { time: clock(at) })}</small>
      </>
    )
  if (offline) return <Empty icon={WifiOff} title={t('offline')} text={t('watchOffline')} />
  if (data === undefined) return <div className="skeleton">AlaTau</div>
  return <Empty icon={LinkIcon} title={t('watchGone')} text={t('watchGoneHint')} />
}
export default function WatchPage() {
  const { t } = useTranslation(),
    { hash } = useLocation(),
    token = tokenFrom(hash)
  useNoIndex()
  return (
    <main className="page stack watch">
      <header className="row spread">
        <h1>{t('watchTitle')}</h1>
        <Controls />
      </header>
      <Status key={token} token={token} />
      <Link className="btn" to="/">
        {t('about')}
      </Link>
    </main>
  )
}
