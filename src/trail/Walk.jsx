import { useTranslation } from 'react-i18next'
import { Footprints, Navigation, X } from 'lucide-react'
import { measure } from './format'
import { trailProgress } from './geo'

export function WalkPin({ heading }) {
  return (
    <span className="walkPin" style={{ '--bearing': (heading ?? 0) + 'deg' }} aria-hidden="true">
      {heading == null ? <Footprints size={18} /> : <Navigation size={18} />}
    </span>
  )
}

export function WalkStatus({ track, reading, stop }) {
  const { t } = useTranslation()
  const position = reading?.position
  const progress = position && trailProgress(position, track.line)
  let status = t(reading?.error || (navigator.geolocation ? 'gpsFinding' : 'gpsError'))
  let offTrail = false
  if (progress) {
    const accuracy = position.accuracy
    offTrail = accuracy <= 65 && progress.meters > Math.max(40, accuracy * 1.5)
    if (accuracy > 65) status = t('walkLowAccuracy')
    else if (offTrail) {
      status = t('walkAway', { distance: measure(Math.round(progress.meters), 'm') })
    } else if (progress.remaining <= 20 && progress.meters <= 20) status = t('walkArrived')
    else {
      const remaining = progress.remaining
      const distance =
        remaining >= 1000 ? measure(remaining / 1000, 'km') : measure(Math.round(remaining), 'm')
      status = t('walkRemaining', { distance })
    }
  }
  return (
    <section className="walkPanel glass row spread" aria-label={t('walkMode')}>
      <div className="walkSummary">
        <strong className="row">
          <Footprints size={17} /> {t('walkMode')}
        </strong>
        <small className={offTrail ? 'danger' : undefined} role="status">
          {status}
        </small>
      </div>
      <button className="icon" onClick={stop} aria-label={t('walkStop')}>
        <X size={19} />
      </button>
    </section>
  )
}
