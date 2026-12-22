import { useTranslation } from 'react-i18next'
import { CircleCheck, Circle } from 'lucide-react'
export default function ChallengeCard({ challenge, marked, onToggle }) {
  const { t } = useTranslation()
  const done = challenge.completed || marked
  return (
    <article className="panel stack">
      <div className="row spread">
        <h3 className="grow">{challenge.title}</h3>
        <span className={'pill ' + (done ? 'ok' : '')}>+{challenge.points}</span>
      </div>
      <p className="muted">{challenge.description}</p>
      <div className="row spread">
        <small>{challenge.category}</small>
        <button
          className={'btn ' + (done ? 'tint' : '')}
          aria-pressed={done}
          disabled={challenge.completed}
          onClick={onToggle}
        >
          {done ? <CircleCheck size={18} /> : <Circle size={18} />}
          {t(done ? 'challengeDone' : 'challengeMark')}
        </button>
      </div>
    </article>
  )
}
