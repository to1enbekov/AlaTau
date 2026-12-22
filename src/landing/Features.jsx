import { useTranslation } from 'react-i18next'
import {
  BookOpenText,
  Clock3,
  Flag,
  HeartHandshake,
  MapPinPlus,
  MessageSquareText,
  Radio,
  ThumbsUp,
  Timer,
  UsersRound,
} from 'lucide-react'
import Phone from './Phone'
const features = [
  { key: 'crowdsourcing', image: 'map', tone: 'green', icons: [MapPinPlus, ThumbsUp, Clock3] },
  { key: 'coordination', image: 'group', tone: 'blue', icons: [UsersRound, Flag, Timer, HeartHandshake] },
  { key: 'sos', image: 'sos', tone: 'red', icons: [Radio, MessageSquareText, BookOpenText] },
]
export default function Features() {
  const { t } = useTranslation()
  return (
    <div className="features">
      {features.map(({ key, image, tone, icons }) => (
        <article key={key} className={'feature ' + tone}>
          <div className="featureText">
            <h2>{t(key)}</h2>
            <p>{t(key + 'Lead')}</p>
            <ul>
              {icons.map((Icon, i) => (
                <li key={i}>
                  <span className={'rowIcon ' + tone}>
                    <Icon size={18} />
                  </span>
                  {t(key + (i + 1))}
                </li>
              ))}
            </ul>
          </div>
          <Phone name={image} alt={t(key)} />
        </article>
      ))}
    </div>
  )
}
