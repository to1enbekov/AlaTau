import { useTranslation } from 'react-i18next'
import {
  CalendarClock,
  Clock3,
  Flag,
  House,
  Mountain,
  Phone,
  Radio,
  Siren,
  TriangleAlert,
} from 'lucide-react'
import { List, Row } from '../ui/List'
import { ago, dateTime } from './format'
import { byId } from './tracks'
const looks = {
  planned: [CalendarClock, 'blue', 'watchPlanned', 'watchPlannedHint'],
  active: [Mountain, 'green', 'watchActive', 'watchActiveHint'],
  late: [TriangleAlert, 'orange', 'watchLate', 'watchLateHint'],
  sos: [Siren, 'red', 'watchSos', 'watchSosHint'],
  returned: [House, 'green', 'watchReturned', 'watchReturnedHint'],
}
export default function WatchCard({ data, time }) {
  const { t } = useTranslation()
  const [Icon, tone, title, hint] = looks[data.state] || looks.active
  const urgent = ['late', 'sos'].includes(data.state)
  return (
    <>
      <section className="panel stack watchCard" data-state={data.state} role="status">
        <span className={'rowIcon bigIcon ' + tone}>
          <Icon size={28} />
        </span>
        <h2>{t(title)}</h2>
        <p>{t(hint)}</p>
        {urgent && (
          <a className="btn emergency" href="tel:112">
            <Phone size={18} /> {t('call')}
          </a>
        )}
      </section>
      <List title={data.name} note={t('watchPrivacy')}>
        <Row
          icon={Mountain}
          tone="green"
          title={byId(data.track).title}
          detail={data.title !== byId(data.track).title ? data.title : null}
        />
        <Row icon={CalendarClock} tone="blue" title={t('start')} value={dateTime(data.starts_at)} />
        <Row icon={Clock3} tone="orange" title={t('returnTime')} value={dateTime(data.deadline)} />
        {data.returned_at && (
          <Row icon={House} tone="green" title={t('watchReturned')} value={dateTime(data.returned_at)} />
        )}
        <Row
          icon={Flag}
          tone="purple"
          title={t('checks')}
          value={t('progressCount', { done: data.passed, total: data.total })}
        />
        <Row
          icon={Radio}
          title={t('watchSeen')}
          value={data.seen ? ago(data.seen, time) : t('watchNoContact')}
        />
      </List>
    </>
  )
}
