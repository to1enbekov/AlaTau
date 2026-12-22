import { useTranslation } from 'react-i18next'
import { CloudLightning, Snowflake, Umbrella, Wind } from 'lucide-react'
import { dateTime, measure, number } from './format'
import { useTrail } from './state'
import { label } from './hazards'
import Week from './Week'
import Guide from './Guide'
const tone = (v) => (v >= 65 ? ' high' : v >= 35 ? ' middle' : '')
const severe = (list) => list.some((f) => f.code >= 95 || f.gust >= 60)
export function RiskBand({ result, loading }) {
  const { t } = useTranslation()
  if (loading)
    return (
      <p role="status" className="placeholder">
        {t('feedLoading')}
      </p>
    )
  return (
    <div className={'riskBand ' + result.level}>
      <div>
        <h2>{t('risk')}</h2>
        <strong>{t(result.level)}</strong>
      </div>
      <span className="riskScore">
        {result.score}
        <small>/100</small>
      </span>
    </div>
  )
}
function Risk({ result, forecasts, along }) {
  const { t } = useTranslation()
  return (
    <section className="panel stack">
      <RiskBand result={result} loading={forecasts.loading} />
      {!forecasts.loading && (
        <>
          {(result.factors.weather >= 65 || severe(forecasts)) && <p className="danger">{t('decline')}</p>}
          <h3>{t('riskWhy')}</h3>
          <div className="factors">
            {Object.entries(result.factors).map(([k, v]) => (
              <div key={k}>
                <span>
                  {t(k)} {result.assumed.includes(k) && <small>· {t('estimate')}</small>}
                </span>
                <b>{v == null ? '—' : Math.round(v)}</b>
                <progress className={'bar' + tone(v)} value={v || 0} max={100} aria-label={t(k)} />
              </div>
            ))}
          </div>
          {!result.complete && <small>{t('partial')}</small>}
          {along.some((p) => p.example) && <small>{t('noExamples')}</small>}
          <small>{t('experimental')}</small>
        </>
      )}
    </section>
  )
}
function Forecast({ forecasts, start }) {
  const { t } = useTranslation(),
    s = useTrail()
  const updated = forecasts.saved || forecasts.snapshot
  return (
    <section className="panel stack">
      <h2>{t('forecast')}</h2>
      {forecasts.stale && (
        <b>
          {t('cachedWeather')} {dateTime(forecasts.saved)}
        </b>
      )}
      {forecasts.length ? (
        forecasts.map((r, i) => (
          <div key={i} className="forecastRow">
            <div className="row spread">
              <span>
                <b>{measure(r.alt, 'm')}</b>
                <br />
                <small>0 °C ↑ {measure(r.zero, 'm')}</small>
              </span>
              <b className="temperature">{number(r.temp)} °C</b>
            </div>
            <div className="forecastFacts">
              <span>
                <Wind size={16} />
                {measure(r.wind, 'speed')} · {t('gusts')} {measure(r.gust, 'speed')}
              </span>
              <span>
                <Umbrella size={16} />
                {measure(r.rain, 'mm')}
              </span>
              <span>
                <Snowflake size={16} />
                {t('snow')} {measure(r.snow, 'cm')}
              </span>
              {r.code >= 95 && (
                <span className="danger">
                  <CloudLightning size={16} />
                  {t('storm')}
                </span>
              )}
            </div>
          </div>
        ))
      ) : (
        <p>{t('noWeather')}</p>
      )}
      <small>
        {t('plannedWeather')} · {dateTime(forecasts.period || start)}
        <br />
        {forecasts.snapshot ? t('archiveWeather') : s.demo ? t('demoOnly') : 'Open-Meteo'} · Almaty (UTC+5)
        {updated && (
          <>
            <br />
            {t('updatedWeather')} · {dateTime(updated)}
          </>
        )}
      </small>
    </section>
  )
}
export default function Conditions({ plan }) {
  const { t } = useTranslation(),
    { track, forecasts, result, members, along, start } = plan
  return (
    <>
      <Risk {...{ result, forecasts, along }} />
      <Forecast {...{ forecasts, start }} />
      <Week track={track} members={members} />
      <section className="panel stack">
        <h2>{t('hazards')}</h2>
        {along.length ? (
          along.map((p) => (
            <p key={p.id} data-track-report={p.id}>
              <b>{t(label(p.kind))}</b>
              <br />
              <small>
                {p.example && t('example') + ' · '}
                {t(p.status)} · {dateTime(p.created_at)}
              </small>
            </p>
          ))
        ) : (
          <p>{t('noReports')}</p>
        )}
        <small>
          {t([10, 11, 0, 1, 2, 3].includes(new Date().getMonth()) ? 'seasonSnow' : 'seasonFlood')}
        </small>
      </section>
      <section className="panel">
        <Guide mode="analysis" />
      </section>
    </>
  )
}
