import { clock } from '../trail/format'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Phone, MessageSquare, LocateFixed, BookOpen } from 'lucide-react'
import { attempt, useTrail, locate, notify, uid, now, remote } from './state'
import { submit } from './dispatch'
import { activeGroup, current } from './groups'
import { dms, dd, accuracy, sms } from './coordinates'
import { vibrateSOS } from './native'
import { cards } from './aid'
import { languages } from '../i18n'
function Hold({ fire }) {
  const { t } = useTranslation(),
    ref = useRef(null),
    [held, hold] = useState(false)
  function stop() {
    clearTimeout(ref.current)
    ref.current = null
    hold(false)
  }
  useEffect(() => {
    document.addEventListener('visibilitychange', stop)
    window.addEventListener('blur', stop)
    return () => {
      clearTimeout(ref.current)
      document.removeEventListener('visibilitychange', stop)
      window.removeEventListener('blur', stop)
    }
  }, [])
  function start() {
    if (ref.current) return
    hold(true)
    navigator.vibrate?.(35)
    ref.current = setTimeout(() => {
      stop()
      vibrateSOS().catch(() => {})
      attempt(fire)
    }, 3000)
  }
  return (
    <button
      className={'hold ' + (held ? 'holding' : '')}
      aria-label={t('hold')}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId)
          start()
        }
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onKeyDown={(e) => {
        if ([' ', 'Enter'].includes(e.key)) {
          e.preventDefault()
          if (!e.repeat) start()
        }
      }}
      onKeyUp={stop}
    >
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="47" pathLength="100" />
      </svg>
      SOS
    </button>
  )
}
export default function SosPage() {
  const { t, i18n } = useTranslation(),
    s = useTrail(),
    g = current(s)
  const [kind, choose] = useState('injury'),
    [gps, record] = useState(s.gps),
    [busy, wait] = useState(false),
    [status, mark] = useState('')
  const own = s.sos.find((x) => x.user_id === uid() && !x.cancelled_at)
  const p = gps || s.gps || (own?.lat != null ? { ...own, updated_at: own.created_at } : null)
  async function update() {
    const fix = await locate()
    record(fix)
    return fix
  }
  async function fire() {
    wait(true)
    try {
      const fix = await Promise.race([
        update().catch(() => null),
        new Promise((resolve) => setTimeout(() => resolve(null), 4500)),
      ])
      const row = {
        id: crypto.randomUUID(),
        group_id: activeGroup(g) ? g.id : null,
        kind,
        lat: fix?.lat ?? null,
        lon: fix?.lon ?? null,
        altitude: fix?.altitude ?? null,
        accuracy: fix?.accuracy ?? null,
        created_at: now(),
      }
      const response = await submit('sos_events', row)
      mark(response === 'posted' ? 'accepted' : response === 'local' ? 'manual' : response)
    } catch {
      mark('manual')
    } finally {
      wait(false)
    }
  }
  const body =
    'SOS · AlaTau · ' +
    t(own?.kind || kind) +
    ' · ' +
    (p ? dd(p) + ' ' + accuracy(p) : t('noGPS')) +
    ' · ' +
    (g?.title || '')
  return (
    <main className="page stack sosPage">
      <h1>SOS</h1>
      <p className="danger">{t(s.demo ? 'demoOnly' : 'emergency')}</p>
      {s.sos
        .filter((x) => !x.cancelled_at)
        .map((x) => (
          <article className="panel stack" key={x.id}>
            <strong className="danger">SOS · {t(x.kind)}</strong>
            <p>
              {s.members.find((m) => m.user_id === x.user_id)?.name} ·{' '}
              {x.lat != null ? dd(x) + ' ' + accuracy(x) : t('noGPS')}
            </p>
            {s.cards
              ?.filter((c) => c.user_id === x.user_id)
              .map((c) => (
                <p key={c.user_id}>
                  {t('blood')} · {c.blood} · {t('allergies')} · {c.allergies}
                </p>
              ))}
          </article>
        ))}
      {!own && (
        <>
          <div className="chips">
            {['injury', 'lost', 'weather', 'other'].map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => choose(k)}
                className={'btn grow ' + (kind === k ? 'chosenKind' : '')}
              >
                {t(k === 'weather' ? 'weatherSOS' : k)}
              </button>
            ))}
          </div>
          {busy ? <b>GPS…</b> : <Hold fire={fire} />}
          <p className="text-center">{t('hold')}</p>
        </>
      )}
      {!s.demo && (!remote() || !s.userId) && <small>{t('localOnly')}</small>}
      {status && <strong role="status">{t(status)}</strong>}
      {!s.demo && (
        <div className="stack">
          <a className="btn emergency grow" href="tel:112">
            <Phone />
            {t('call')}
          </a>
          {(s.contacts.length ? s.contacts : [{ phone: '' }]).map((c) => (
            <a
              key={c.id || c.phone}
              className="btn grow"
              href={sms(c.phone, body, /iPhone|iPad/.test(navigator.userAgent))}
            >
              <MessageSquare />
              {p ? t('smsCoords') : 'SMS'}
              {c.name ? ' · ' + c.name : ''}
            </a>
          ))}
        </div>
      )}
      {own && (
        <button
          className="btn"
          onClick={() =>
            attempt(async () => {
              const m = await submit('cancel', { id: own.id, cancelled_at: now() })
              mark(remote() && m === 'posted' ? 'accepted' : m)
            })
          }
        >
          {t('falseAlarm')}
        </button>
      )}
      <article className="panel stack">
        <h2>{t('GPS')}</h2>
        {p ? (
          <>
            <b style={{ fontSize: 'clamp(18px,5vw,26px)' }}>{dd(p)}</b>
            <p>
              {dms(p.lat, true)} · {dms(p.lon, false)}
            </p>
            <small>
              {accuracy(p)} · {clock(p.updated_at)}
            </small>
            <button
              className="btn"
              onClick={() =>
                attempt(async () => {
                  await navigator.clipboard.writeText(body)
                  notify(t('copied'))
                })
              }
            >
              <Copy />
              {t('copy')}
            </button>
          </>
        ) : (
          <small>{t('noGPS')}</small>
        )}
        <button className="btn tint" onClick={() => attempt(update)}>
          <LocateFixed />
          {t('refresh')} GPS
        </button>
      </article>
      <section className="panel stack disclosures">
        <h2 className="row">
          <BookOpen />
          {t('aidGuide')}
        </h2>
        <small>{t('warning')}</small>
        {cards.map(([k, url, ...text]) => (
          <details key={k}>
            <summary className="font-semibold">{t(k)}</summary>
            <p>{text[languages.indexOf(i18n.language)]}</p>
            <a className="sourceLink" rel="noreferrer" target="_blank" href={url}>
              {t('source')} ↗
            </a>
          </details>
        ))}
      </section>
    </main>
  )
}
