import { useTranslation } from 'react-i18next'
import { weights } from '../trail/risk'
import { number } from '../trail/format'
// The bars read the weights the app really uses, so the page cannot drift from the model.
export default function RiskModel() {
  const { t } = useTranslation()
  return (
    <section id="risk" className="riskModel">
      <div>
        <h2>{t('risk')}</h2>
        <p>{t('riskLead')}</p>
        <p className="quiet">{t('experimental')}</p>
      </div>
      <dl>
        {Object.entries(weights).map(([key, weight]) => (
          <div key={key} style={{ '--w': weight / weights.weather }}>
            <dt>{t(key)}</dt>
            <dd>{number(Math.round(weight * 100))}%</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
