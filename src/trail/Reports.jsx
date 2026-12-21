import { Segments } from './Widgets'
import { HazardIcon } from './Markers'
import { dateTime, measure, ago } from '../trail/format'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, MapPin, LocateFixed } from 'lucide-react'
import { Link } from 'react-router-dom'
import Sheet from './Sheet'
import { attempt, useTrail, locate, uid, remote, notify, now } from './state'
import { levels, ttl, label, compress, active } from './hazards'
import { submit } from './dispatch'
import { distance, trailDistance } from './geo'
import { byId } from './tracks'
function Form({ draft, update, close, pick }) {
  const { t } = useTranslation(),
    [busy, wait] = useState(false)
  const { kind, severity, description, point, file } = draft
  const s = useTrail(),
    guest = !!remote() && !s.userId
  const [position, fix] = useState(null),
    [gpsError, setGpsError] = useState(false),
    [sendError, setSendError] = useState(''),
    [request, retry] = useState(0)
  useEffect(() => {
    if (guest) return
    let live = true
    locate()
      .then((p) => {
        if (live) fix(p)
      })
      .catch(() => {
        if (live) setGpsError(true)
      })
    return () => {
      live = false
    }
  }, [guest, request])
  const change = (v) => update({ ...draft, ...v })
  async function send() {
    wait(true)
    setSendError('')
    try {
      const gps = !s.demo && Date.now() - Date.parse(position.updated_at) < 30000 ? position : await locate(),
        p = point || gps
      const distant = distance(gps, p) > 500
      const data = {
        photoAI: !!file && !!draft.photoAI,
        id: crypto.randomUUID(),
        kind,
        severity,
        description,
        lon: p.lon,
        lat: p.lat,
        gpsLon: gps.lon,
        gpsLat: gps.lat,
        is_remote: distant,
        altitude: p.altitude ?? (distant ? null : gps.altitude),
        created_at: now(),
      }
      const photo = await compress(file).catch(() => {
        throw Error('photoDecode')
      })
      const result = await submit('report', data, photo)
      close()
      notify(t(result))
    } catch (e) {
      if (e.message === t('gpsError')) {
        setGpsError(true)
        fix(null)
      } else if (e.message === 'photoDecode') setSendError('reportPhotoError')
      else if (/rate limit/i.test(e.message)) setSendError('reportRateLimit')
      else setSendError('reportSendError')
    } finally {
      wait(false)
    }
  }
  return (
    <Sheet
      title={t('reportTitle')}
      close={close}
      footer={
        <div className="stickySend">
          {guest ? (
            <Link to="/app/profile" className="btn primary">
              {t('login')}
            </Link>
          ) : (
            <button className="btn primary" disabled={!kind || busy || !position || gpsError} onClick={send}>
              {busy ? '…' : t('send')}
            </button>
          )}
        </div>
      }
    >
      {guest ? (
        <Link className="btn tint" to="/app/profile">
          {t('reportSign')}
        </Link>
      ) : gpsError ? (
        <button
          className="btn tint"
          role="alert"
          onClick={() => {
            setGpsError(false)
            fix(null)
            retry(request + 1)
          }}
        >
          {t('gpsRetry')}
        </button>
      ) : !position ? (
        <p role="status">{t('gpsFinding')}</p>
      ) : point && distance(position, point) > 500 ? (
        <strong>{t('remoteReport')}</strong>
      ) : null}
      {sendError && <p role="alert">{t(sendError)}</p>}
      <div className="hazardGrid">
        {Object.keys(ttl).map((k) => (
          <button
            aria-pressed={k === kind}
            key={k}
            onClick={() => change({ kind: k, severity: ['spring', 'signal', 'shelter'].includes(k) ? 1 : 3 })}
          >
            <span
              className={
                'hazardShape lvl' +
                (['spring', 'signal', 'shelter'].includes(k)
                  ? 1
                  : ['animals', 'damage', 'offline'].includes(k)
                    ? 2
                    : 3)
              }
            >
              <HazardIcon kind={k} />
            </span>
            {t(label(k))}
          </button>
        ))}
      </div>
      <div className="row">
        <button className={'btn grow ' + (!point ? 'tint' : '')} onClick={() => change({ point: null })}>
          <LocateFixed size={18} /> GPS
        </button>
        <button className={'btn grow ' + (point ? 'tint' : '')} onClick={pick}>
          <MapPin size={18} />
          {point ? point.lat.toFixed(4) + ', ' + point.lon.toFixed(4) : t('point')}
        </button>
      </div>
      <Segments
        title={t('severity')}
        items={levels.map((k, i) => [i + 1, t(k)])}
        value={severity}
        onChange={(severity) => change({ severity })}
      />
      <textarea
        maxLength={600}
        aria-label={t('description')}
        placeholder={t('description')}
        value={description}
        onChange={(e) => change({ description: e.target.value })}
      />
      <label className="btn">
        <Camera />
        {file?.name || t('photo')}
        <input
          type="file"
          className="sr-only"
          accept="image/*"
          onChange={(e) => {
            change({ photoAI: false, file: e.target.files[0] })
          }}
        />
      </label>
      {file && (
        <button
          className="btn"
          type="button"
          onClick={() => {
            change({ file: null, photoAI: false })
            setSendError('')
          }}
        >
          {t('reportRemovePhoto')}
        </button>
      )}
      {file && remote() && (
        <label className="row">
          <input
            type="checkbox"
            checked={!!draft.photoAI}
            onChange={(e) => change({ photoAI: e.target.checked })}
          />
          {t('photoConsent')}
        </label>
      )}
      <small>{t('reportHelp')}</small>
    </Sheet>
  )
}
export function Photo({ photo }) {
  const [url, setURL] = useState('')
  useEffect(() => {
    if (photo && remote())
      remote()
        .storage.from('hazards')
        .createSignedUrl(photo, 120)
        .then(({ data }) => setURL(data?.signedUrl))
  }, [photo])
  const src = remote() ? url : photo
  return src ? <img src={src} alt="" className="w-full rounded-xl" /> : null
}
export default function Reports({ sheet, show, focus, reports }) {
  const s = useTrail(),
    { t } = useTranslation(),
    [along, filter] = useState(true)
  const initial = { kind: '', severity: 3, point: null, description: '' }
  const [draft, update] = useState(initial)
  const close = () => {
    update(initial)
    show('')
  }
  if (sheet === 'pick')
    return (
      <button className="btn glass pick" onClick={close}>
        {t('selectPoint')} · {t('cancel')}
      </button>
    )
  if (sheet === 'report')
    return <Form draft={draft} update={update} close={close} pick={() => show('pick')} />
  if (sheet === 'placed')
    return (
      <Form
        draft={{ ...draft, point: focus }}
        update={(v) => {
          update(v)
          show('report')
        }}
        close={close}
        pick={() => show('pick')}
      />
    )
  if (sheet === 'near') {
    const list = reports.filter((r) =>
      along ? trailDistance(r, byId(s.trackId).line) < 300 : !s.gps || distance(r, s.gps) < 5000,
    )
    const reviews = s.reports.filter((r) => r.user_id === uid() && r.status === 'review')
    return (
      <Sheet title={t('hazards')} close={close}>
        <div className="row">
          <button className={'btn grow ' + (along ? 'tint' : '')} onClick={() => filter(true)}>
            {t('along')}
          </button>
          <button
            className={'btn grow ' + (!along ? 'tint' : '')}
            onClick={() =>
              attempt(async () => {
                await locate()
                filter(false)
              })
            }
          >
            {t('near')} · {measure(5, 'km')}
          </button>
        </div>
        {!list.length && <p>{t('noReports')}</p>}
        {list.map((p) => (
          <button className="btn spread" data-report={p.id} key={p.id} onClick={() => show(p)}>
            {t(label(p.kind))}
            <small>
              {p.example && t('example') + ' · '}
              {p.is_remote && t(p.status === 'confirmed' ? 'remoteOrigin' : 'remoteReport') + ' · '}
              {t(p.status)} · {ago(p.created_at, s.demo ? s.demoTime : undefined)}
            </small>
          </button>
        ))}
        {!!reviews.length && (
          <>
            <h3>{t('myReportsInReview')}</h3>
            {reviews.map((p) => (
              <button className="btn spread" data-review-report={p.id} key={p.id} onClick={() => show(p)}>
                {t(label(p.kind))}
                <small>{dateTime(p.created_at)}</small>
              </button>
            ))}
          </>
        )}
      </Sheet>
    )
  }
  if (!sheet?.kind) return null
  const p = s.reports.find((r) => r.id === sheet.id) || sheet
  return (
    <Sheet title={t(label(p.kind))} close={close}>
      <b>
        {t(levels[p.severity - 1])} · {t(p.status)}
      </b>
      {p.status === 'review' && <p>{t('reportReviewHelp')}</p>}
      {p.example && (
        <small>
          {t('example')} · ✓ {p.votes.length}
        </small>
      )}
      {p.is_remote && <b>{t(p.status === 'confirmed' ? 'remoteOrigin' : 'remoteReport')}</b>}
      <p>{p.note ? t(p.note) : p.description}</p>
      <Photo photo={p.photo} />
      <small>
        {dateTime(p.created_at)} · {p.lat.toFixed(5)}, {p.lon.toFixed(5)} ·{' '}
        {p.altitude != null ? measure(p.altitude) : ''}
      </small>
      {(!p.example || s.demo) &&
        uid() !== p.user_id &&
        !p.voted &&
        !p.moderated &&
        active(p, s.demo ? s.demoTime : undefined) &&
        [true, false].map((yes) => (
          <button
            className="btn"
            key={String(yes)}
            onClick={() =>
              attempt(async () => {
                const gps = await locate()
                if (distance(p, gps) > 500) throw Error(t('range'))
                const msg = await submit('vote', { rid: p.id, yes, x: gps.lon, y: gps.lat })
                close()
                notify(t(msg))
              })
            }
          >
            {t(yes ? 'present' : 'gone')}
          </button>
        ))}
    </Sheet>
  )
}
