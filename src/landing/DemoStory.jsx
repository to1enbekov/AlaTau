import { useTranslation } from 'react-i18next'
import { Footprints, House, Mountain, Play, Siren, UserRoundX } from 'lucide-react'
import { demoMode } from '../trail/links'
const events = [
  ['walking', Footprints, 'green'],
  ['behind', UserRoundX, 'orange'],
  ['rockfall', Mountain, 'orange'],
  ['alarmDemo', Siren, 'red'],
  ['completed', House, 'green'],
]
export default function DemoStory() {
  const { t } = useTranslation()
  return (
    <section className="demoStory">
      <div className="stack">
        <h2>{t('simulate')}</h2>
        <p>{t('demoLead')}</p>
        <button className="btn primary" onClick={() => demoMode(true)}>
          <Play size={17} fill="currentColor" />
          {t('demoStart')}
        </button>
      </div>
      <ol>
        {events.map(([key, Icon, tone]) => (
          <li key={key}>
            <span className={'rowIcon ' + tone}>
              <Icon size={18} />
            </span>
            {t(key)}
          </li>
        ))}
      </ol>
    </section>
  )
}
