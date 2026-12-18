import TimePicker from './TimePicker'
import { clock, dateTime } from '../trail/format'
import { appOrigin } from './links'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowUp, MapPin } from 'lucide-react'
import { useTrail, attempt, locate, notify, remote, unwrap } from './state'
import { activeGroup, changeGroup, createHike } from './groups'
import { submit } from './dispatch'
import { tracks, byId } from './tracks'
import Sheet from './Sheet'
import { planTime } from './timing'
import { clock as sunClock, parseWall } from './format'
export function Setup({ token, done }) {
  const { t } = useTranslation(),
    s = useTrail()
  const [busy, wait] = useState(false)
  const [track, pick] = useState(s.trackId)
  const [timing, change] = useState(() => planTime(byId(track)))
  const { starts, deadline, sunset, short } = timing
  async function save(e) {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.target))
    wait(true)
    try {
      if (token) {
        if (!remote() || !s.userId) throw Error(t('authRequired'))
        await changeGroup(
          await unwrap(remote().rpc('join_hike', { code: token, display_name: d.display_name })),
        )
        sessionStorage.removeItem('join')
      } else
        await createHike({
          ...d,
          starts: new Date(parseWall(d.starts)).toISOString(),
          deadline: new Date(parseWall(d.deadline)).toISOString(),
          threshold: +d.threshold,
          buffer: +d.buffer,
        })
      done()
    } finally {
      wait(false)
    }
  }
  if (remote() && !s.userId)
    return (
      <Link className="btn tint" to={'/app/profile' + (token ? '?join=' + encodeURIComponent(token) : '')}>
        {t('login')}
      </Link>
    )
  return (
    <form className="stack panel" onSubmit={(e) => attempt(() => save(e))}>
      <h2>{t(token ? 'join' : 'newHike')}</h2>
      <label className="stack">
        {t('name')}
        <input name="display_name" required maxLength={70} autoComplete="given-name" />
      </label>
      {!token && (
        <>
          <label className="stack">
            {t('groupName')}
            <input name="title" required maxLength={90} placeholder="AlaTau" />
          </label>
          <label className="stack">
            {t('track')}
            <select
              name="track"
              value={track}
              onChange={(e) => {
                pick(e.target.value)
                change(planTime(byId(e.target.value), starts))
              }}
            >
              {tracks.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
          {['starts', 'deadline'].map((k, i) => (
            <TimePicker
              key={k}
              name={k}
              title={t(i ? 'returnTime' : 'start')}
              value={timing[k]}
              onChange={(v) => change(i ? { ...timing, deadline: v } : planTime(byId(track), v))}
            />
          ))}
          <small>
            {t('sunset')} · {sunClock(sunset)} · Алматы
          </small>
          {(short || parseWall(deadline) > sunset) && (
            <p role="status" className="danger">
              {t(parseWall(deadline) > sunset ? 'overSun' : 'sunWarning')}
            </p>
          )}
          <div className="row">
            {['threshold', 'buffer'].map((k, i) => (
              <label key={k} className="grow">
                {t(k)}
                <input
                  name={k}
                  required
                  type="number"
                  min={i ? 0 : 50}
                  max={i ? 180 : 5000}
                  defaultValue={i ? 15 : 300}
                />
              </label>
            ))}
          </div>
        </>
      )}
      {(!remote() || !s.userId) && <small>{t(!remote() ? 'guest' : 'authRequired')}</small>}
      <button className="btn primary" disabled={busy}>
        {t(token ? 'join' : 'create')}
      </button>
    </form>
  )
}
export function Chat({ g, leader }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [text, write] = useState('')
  async function post(body, rally = false) {
    if (!body.trim()) return
    const msg = await submit('group_messages', { id: crypto.randomUUID(), group_id: g.id, body, rally })
    write('')
    if (msg === 'pending') notify(t(msg))
  }
  return (
    <section className="panel stack">
      <h2>{t('chat')}</h2>
      {s.messages.slice(-18).map((m) => (
        <div key={m.id} className={m.rally ? 'alert' : ''}>
          <small>
            {s.members.find((x) => x.user_id === m.user_id)?.name} · {clock(m.created_at)}
          </small>
          <p>{m.event ? t(m.event) : m.body}</p>
        </div>
      ))}
      <div className="chips">
        {['ok', 'rest', 'help', 'slow'].map((k) => (
          <button className="btn" key={k} onClick={() => attempt(() => post(t(k)))}>
            {t(k)}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          attempt(() => post(text))
        }}
      >
        <input
          className="grow"
          maxLength={800}
          aria-label={t('message')}
          placeholder={t('message')}
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        <button className="icon primary" aria-label={t('send')}>
          <ArrowUp />
        </button>
      </form>
      {leader && activeGroup(g) && (
        <button
          className="btn tint"
          onClick={() =>
            attempt(async () => {
              const p = await locate()
              await post(t('rally') + ' ' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5), true)
            })
          }
        >
          <MapPin />
          {t('rally')}
        </button>
      )}
    </section>
  )
}
export function HikeSheet({ g, mode, close }) {
  const { t } = useTranslation(),
    s = useTrail()
  const url = appOrigin + '/app/group?join=' + s.invite
  const text = [
    g.title,
    byId(g.track).title,
    dateTime(g.starts_at) + ' — ' + dateTime(g.deadline),
    ...s.members.map((m) => m.name + ' · ' + (m.gear || []).map((k) => t(k)).join(', ')),
    ...s.contacts.map((c) => c.name + ' ' + c.phone),
    t('tripOnly'),
  ].join('\n')
  const value = mode === 'card' ? text : url
  return (
    <Sheet title={t(mode)} close={close}>
      {mode === 'card' ? (
        <>
          <p className="whitespace-pre-wrap">{text}</p>
          <a
            className="btn"
            href="https://www.gov.kz/org/emer-almaty/press/news/details/1321032?lang=ru"
            target="_blank"
            rel="noreferrer"
          >
            ДЧС · Almaty Hike ↗
          </a>
          <button className="btn" onClick={() => window.print()}>
            PDF
          </button>
        </>
      ) : s.invite ? (
        <>
          <QRCodeSVG className="self-center" size={210} marginSize={3} value={url} />
          <a className="btn" href={'https://t.me/share/url?url=' + encodeURIComponent(url)}>
            Telegram
          </a>
        </>
      ) : (
        <p>{t('localInvite')}</p>
      )}
      {(mode === 'card' || s.invite) && (
        <button
          className="btn primary"
          onClick={() =>
            attempt(async () => {
              if (navigator.share) await navigator.share({ text: value })
              else {
                await navigator.clipboard.writeText(value)
                close()
                notify(t('copied'))
              }
            })
          }
        >
          {t(navigator.share ? 'share' : 'copy')}
        </button>
      )}
    </Sheet>
  )
}
