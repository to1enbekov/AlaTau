import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { HeartPulse, Phone, Medal, Sun, Gauge, MountainSnow } from 'lucide-react'
import { useTrail, uid, attempt, notify } from './state'
import { updateLocal } from './local'
import { measure, dateOnly } from './format'
import { Avatar } from './Markers'
import { byId } from './tracks'
import { Picker, Segments } from './Widgets'
import { List, Fold } from '../ui/List'
const finished = (s) => [...s.groups.filter((g) => g.returned_at), ...(s.history || [])]
export function Person({ user, accountLabel }) {
  const { t } = useTranslation(),
    s = useTrail()
  const name = s.demo
    ? s.members.find((m) => m.user_id === uid())?.name || t('sampleName')
    : s.profile.name ||
      s.members.find((x) => x.user_id === uid())?.name ||
      user?.first_name ||
      user?.username ||
      (user ? accountLabel || t('myAccount') : t('sampleName'))
  const score = s.profile.score ?? 50
  const hikes = finished(s)
  const total = (field) => hikes.reduce((v, h) => v + byId(h.track)[field], 0)
  const count = s.reports.filter((p) => p.user_id === uid() && p.status === 'confirmed').length
  return (
    <section className="panel stack">
      <div className="row person">
        <Avatar name={name} index={1} />
        <div>
          <h2>{name}</h2>
          <small>
            {t(score >= 85 ? 'expert' : score >= 60 ? 'explorer' : 'newcomer')} · {t('trust')} {score}
          </small>
        </div>
      </div>
      {(user || s.demo || hikes.length > 0) && (
        <>
          <div className="metrics">
            {[
              [hikes.length, t('hikesCount')],
              [measure(total('meters') / 1000, 'km'), t('oneWay')],
              [measure(total('ascent')), t('uphill')],
              [count, t('confirmed')],
            ].map(([n, k]) => (
              <div key={k}>
                <b>{n}</b>
                <small>{k}</small>
              </div>
            ))}
          </div>
          <div className="chips">
            <span className={'badge ' + (hikes.length ? 'earned' : '')}>
              <Medal size={16} />
              {t('firstHike')} · {hikes.length ? '✓' : '0/1'}
            </span>
            <span className={'badge ' + (count ? 'earned' : '')}>
              <MountainSnow size={16} />
              {t('reportBadge')} · {count ? '✓' : '0/1'}
            </span>
          </div>
        </>
      )}
    </section>
  )
}
export function History() {
  const { t } = useTranslation(),
    hikes = finished(useTrail())
  if (!hikes.length) return null
  return (
    <List title={t('history')}>
      {hikes.map((h) => (
        <div className="listRow" key={h.id}>
          <img className="h-12 w-14 object-cover rounded-xl" alt="" src={byId(h.track).image} />
          <span className="rowText">
            {byId(h.track).title}
            <small>
              {dateOnly(h.returned_at)} · {t('goodReturn')}
            </small>
          </span>
        </div>
      ))}
    </List>
  )
}
export function GuestDetails() {
  const { t } = useTranslation(),
    s = useTrail()
  const save = (patch) =>
    attempt(async () => {
      await updateLocal(() => patch)
      notify(t(s.demo ? 'demoOnly' : 'local'))
    })
  return (
    <List title={t('safetyData')} note={t(s.demo ? 'demoOnly' : 'personalData')}>
      <Fold icon={HeartPulse} tone="red" title={t('med')}>
        <form
          className="stack"
          key={JSON.stringify([s.medical, s.profile.name])}
          onSubmit={(e) => {
            e.preventDefault()
            const { name, ...medical } = Object.fromEntries(new FormData(e.target))
            save({ medical, profile: { ...s.profile, name } })
          }}
        >
          {['name', 'blood', 'allergies'].map((k) => (
            <input
              key={k}
              name={k}
              maxLength={120}
              placeholder={t(k)}
              aria-label={t(k)}
              defaultValue={k === 'name' ? s.profile.name : s.medical[k]}
            />
          ))}
          <button className="btn tint">{t('save')}</button>
        </form>
      </Fold>
      <Fold icon={Phone} tone="green" title={t('contacts')} value={s.contacts.length}>
        <div className="stack">
          {s.contacts.map((c) => (
            <div className="row spread" key={c.id}>
              <span>
                <b>{c.name}</b>
                <br />
                <small>{c.phone}</small>
              </span>
              <button
                className="btn"
                onClick={() => save({ contacts: s.contacts.filter((x) => x.id !== c.id) })}
              >
                {t('remove')}
              </button>
            </div>
          ))}
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.target
              await save({
                contacts: [
                  ...s.contacts,
                  { id: crypto.randomUUID(), ...Object.fromEntries(new FormData(form)) },
                ],
              })
              form.reset()
            }}
          >
            <input required name="name" maxLength={60} placeholder={t('name')} aria-label={t('name')} />
            <input
              required
              name="phone"
              placeholder={t('phone')}
              aria-label={t('phone')}
              type="tel"
              pattern="[+]?[0-9]{7,15}"
            />
            <button className="btn tint">{t('save')}</button>
          </form>
        </div>
      </Fold>
    </List>
  )
}
export function Preferences() {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'auto'),
    [gps, setGPS] = useState(Number(localStorage.getItem('gpsInterval')) || 15)
  return (
    <List title={t('settings')} note={t('gpsHint')}>
      <div className="listRow wrapRow">
        <span className="rowIcon orange">
          <Sun size={18} />
        </span>
        <span className="rowText">{t('theme')}</span>
        <Segments
          title={t('theme')}
          items={['auto', 'light', 'dark'].map((k) => [k, t(k)])}
          value={theme}
          onChange={(v) => {
            setTheme(v)
            localStorage.setItem('theme', v)
            window.dispatchEvent(new Event('theme'))
          }}
        />
      </div>
      <div className="listRow">
        <span className="rowIcon blue">
          <Gauge size={18} />
        </span>
        <span className="rowText">{t('gpsEvery')}</span>
        <Picker
          title={t('gpsEvery')}
          items={[15, 30, 60, 120].map((n) => [n, measure(n, 's')])}
          value={gps}
          onChange={(v) => {
            setGPS(v)
            localStorage.setItem('gpsInterval', v)
          }}
        />
      </div>
    </List>
  )
}
