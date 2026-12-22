import { dateTime, measure, number } from '../trail/format'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles, ArrowUp } from 'lucide-react'
import { usePlan } from './usePlan'
import { remote, useTrail } from './state'
import { cards } from './aid'
import { gear } from './groups'
import { languages } from '../i18n'
import { label } from './hazards'
const patterns = [
  /травм|кров|жара|injur|bleed/i,
  /холод|переохл|тоң|суық|hypo|cold/i,
  /высот|горн.*болез|биік|altitude/i,
  /лавин|көшкін|avalanche/i,
  /гроз|молн|найзағай|thunder|lightning/i,
  /потер|заблуд|адас|lost/i,
]
export default function Guide({ mode = 'guide', preview = false }) {
  const { t, i18n } = useTranslation(),
    s = useTrail(),
    plan = usePlan()
  const { track, forecasts, result: r, members, start, along } = plan
  const [messages, set] = useState([]),
    [busy, wait] = useState(false)
  const missing = gear
    .filter((k) => !members.length || members.some((m) => !m.gear?.includes(k)))
    .map((k) => t(k))
  const time =
    forecasts.length && !forecasts.stale
      ? Math.min(start + track.hours * 3600000 + 3600000, forecasts[0].sunset - 3600000)
      : 0
  const deadline =
    time >= start + track.hours * 3600000 ? t('returnTime') + ' · ' + dateTime(time) : t('noTime')
  const intro =
    track.title +
    ' · ' +
    measure(track.meters / 1000, 'km') +
    '. ' +
    (forecasts.loading || (preview && remote() && !s.updated && s.network)
      ? t('feedLoading')
      : t('risk') + ' ' + r.score + '/100 · ' + t(r.level) + '.') +
    ' ' +
    t('reportCount') +
    ' · ' +
    along.length +
    '. ' +
    along
      .slice(0, 4)
      .map((p) => (p.example ? t('example') + ' · ' : '') + t(label(p.kind)))
      .join(', ')
  const conditions =
    forecasts.length && !forecasts.stale
      ? forecasts
          .map(
            (f) =>
              measure(f.alt) +
              ' · ' +
              number(f.temp) +
              ' °C · ' +
              t('gusts') +
              ' ' +
              measure(f.gust, 'speed'),
          )
          .join(' / ')
      : t('noWeather')
  const check = t('checklist') + ' · ' + (missing.join(', ') || '✓') + '. ' + deadline
  async function ask(question, kind) {
    wait(true)
    const matched = patterns.findIndex((re) => re.test(question))
    const card = cards[matched],
      knowledge = card?.[languages.indexOf(i18n.language) + 2]
    const local =
      knowledge ||
      (/погод|райы|weather|ветер/i.test(question)
        ? conditions
        : /снаря|жабд|gear/i.test(question)
          ? check
          : kind === 'digest'
            ? intro + ' ' + conditions
            : intro + ' ' + conditions + '. ' + check)
    let answer
    if (remote() && s.userId && s.network && !preview) {
      const context = {
        trail: track.title,
        distance: track.meters,
        forecast: forecasts.stale ? [] : forecasts,
        knowledge,
        groupSize: members.length,
        missing,
        verdict: t(r.level),
        deadline,
        reports: r.samples.map((p) => ({ kind: p.kind, status: p.status, severity: p.severity })),
      }
      const response = await remote()
        .functions.invoke('guide', { body: { mode: kind, locale: i18n.language, question, context } })
        .catch(() => null)
      answer = response?.data?.answer
    }
    set((old) => [...old.slice(-3), { question, body: answer || local, source: card?.[1], model: !!answer }])
    wait(false)
  }
  return (
    <div className="stack">
      <h2 className="row">
        <Sparkles size={22} />
        {t(mode)}
      </h2>
      <p>{intro}</p>
      {mode === 'digest' && <p>{conditions}</p>}
      {mode === 'analysis' && <p>{check}</p>}
      {messages.map((m, i) => (
        <article key={i} className="stack">
          <b>{m.question}</b>
          <p>{m.body}</p>
          <small>
            {m.model ? 'AI' : t('rules')}
            {m.source && (
              <>
                {' · '}
                <a className="underline" href={m.source} target="_blank" rel="noreferrer">
                  {t('source')} ↗
                </a>
              </>
            )}
          </small>
        </article>
      ))}
      <div className="chips">
        {['weather', 'gear', 'analysis'].map((k) => (
          <button
            className="btn tint"
            disabled={busy}
            key={k}
            onClick={() => ask(t(k), k === 'analysis' ? k : mode)}
          >
            {t(k)}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          ask(e.target.q.value, mode)
          e.target.reset()
        }}
      >
        <input
          name="q"
          className="field grow"
          aria-label={t('ask')}
          required
          maxLength={350}
          placeholder={t('ask')}
        />
        <button className="icon primary" disabled={busy} aria-label={t('send')}>
          <ArrowUp />
        </button>
      </form>
      <small>
        {t('disclaimer')}{' '}
        <a href="https://open-meteo.com/" className="underline">
          Open-Meteo
        </a>{' '}
        ·{' '}
        <a className="underline" href="https://www.openstreetmap.org/copyright">
          OSM
        </a>
      </small>
    </div>
  )
}
