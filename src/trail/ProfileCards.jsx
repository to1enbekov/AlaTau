import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { HeartPulse, Phone, Medal, Sun, Gauge, MountainSnow } from 'lucide-react'
import { useTrail, uid, attempt, notify } from './state'
import { updateLocal } from './local'
import { measure, dateOnly } from './format'
import { Avatar } from './Markers'
import { byId } from './tracks'
import { Picker, Segments } from './Widgets'
import './map.css'
export function ProfileCards({ user, accountLabel }) {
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
  const hikes = [...s.groups.filter((g) => g.returned_at), ...(s.history || [])]
  const total = (field) => hikes.reduce((v, h) => v + byId(h.track)[field], 0)
  const count = s.reports.filter((p) => p.user_id === uid() && p.status === 'confirmed').length
  return (
    <>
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
        <div className="statsGrid">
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
          <span className="statTag row">
            <Medal size={16} />
            {t('firstHike')} · {hikes.length ? '✓' : '0/1'}
          </span>
          <span className="statTag row">
            <MountainSnow size={16} />
            {t('reportBadge')} · {count ? '✓' : '0/1'}
          </span>
        </div>
      </section>
      <section className="stack">
        <h3>{t('history')}</h3>
        {hikes.length ? (
          hikes.map((h) => (
            <div className="panel row" key={h.id}>
              <img className="h-14 w-16 object-cover rounded-xl" alt="" src={byId(h.track).image} />
              <div>
                <b>{byId(h.track).title}</b>
                <br />
                <small>
                  {dateOnly(h.returned_at)} · {t('goodReturn')}
                </small>
              </div>
            </div>
          ))
        ) : (
          <small>{t('noHistory')}</small>
        )}
      </section>
    </>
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
    <section className="panel stack preferences">
      <small>{t(s.demo ? 'demoOnly' : 'personalData')}</small>
      <details>
        <summary>
          <HeartPulse />
          {t('med')}
        </summary>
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
      </details>
      <details>
        <summary>
          <Phone />
          {t('contacts')} · {s.contacts.length}
        </summary>
        {s.contacts.map((c) => (
          <div className="row spread" key={c.id}>
            <b>
              {c.name} · {c.phone}
            </b>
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
          <input required name="name" maxLength={60} placeholder={t('name')} />
          <input required name="phone" placeholder={t('phone')} type="tel" pattern="[+]?[0-9]{7,15}" />
          <button className="btn tint">{t('save')}</button>
        </form>
      </details>
      {!s.demo && (
        <details>
          <summary>{t('login')} · Email</summary>
          <small>{t('guestAuth')}</small>
        </details>
      )}
    </section>
  )
}
export function Preferences() {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'auto'),
    [gps, setGPS] = useState(Number(localStorage.getItem('gpsInterval')) || 15)
  return (
    <section className="panel stack preferences">
      <h2>{t('settings')}</h2>
      <div className="row">
        <Sun />
        {t('theme')}
      </div>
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
      <div className="row spread">
        <span className="row">
          <Gauge /> GPS
        </span>
        <Picker
          title="GPS"
          items={[15, 30, 60, 120].map((n) => [n, measure(n, 's')])}
          value={gps}
          onChange={(v) => {
            setGPS(v)
            localStorage.setItem('gpsInterval', v)
          }}
        />
      </div>
    </section>
  )
}
