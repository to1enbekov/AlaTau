import {
  MountainSnow,
  TriangleAlert,
  Waves,
  Snowflake,
  Construction,
  PawPrint,
  PersonStanding,
  CloudLightning,
  Ban,
  Droplets,
  House,
  Signal,
  WifiOff,
  Navigation,
  Radio,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { label } from './hazards'
const icons = {
  avalanche: MountainSnow,
  rockfall: TriangleAlert,
  water: Waves,
  ice: Snowflake,
  damage: Construction,
  animals: PawPrint,
  lost: PersonStanding,
  storm: CloudLightning,
  closed: Ban,
  spring: Droplets,
  shelter: House,
  signal: Signal,
  offline: WifiOff,
}
export function HazardIcon({ kind, size = 18 }) {
  const Icon = icons[kind] || TriangleAlert
  return <Icon size={size} strokeWidth={2} />
}
export function Avatar({ name, index = 0, status = '', count = 0 }) {
  return (
    <span className={'face face' + (index % 5) + ' ' + status}>
      {name
        ?.trim()
        .split(/\s+/)
        .map((s) => s[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || '·'}
      {count > 0 && <em>+{count}</em>}
    </span>
  )
}
export function Point({ p, activate }) {
  const { t } = useTranslation()
  const text = p.kind
    ? t(label(p.kind)) +
      (p.is_remote ? ' · ' + t(p.status === 'confirmed' ? 'remoteOrigin' : 'remoteReport') : '') +
      (p.example ? ' · ' + t('example') : '')
    : p.names || p.label
  return (
    <button
      aria-label={text}
      className={'point ' + (p.focused ? 'spot ' : '') + (p.kind ? 'hazardPoint' : '')}
      onClick={(e) => {
        e.stopPropagation()
        activate?.(p)
      }}
    >
      {p.kind ? (
        <span className={'hazardShape lvl' + p.severity}>
          <HazardIcon kind={p.kind} />
          {p.count > 1 ? <em>{p.count}</em> : p.is_remote && <em>{p.status === 'confirmed' ? '↗' : '?'}</em>}
        </span>
      ) : p.index ? (
        <Avatar name={p.label} index={p.index} count={(p.count || 1) - 1} status={p.status} />
      ) : p.label === 'GPS' ? (
        <span className="mePoint" style={{ '--bearing': (p.heading || 0) + 'deg' }}>
          {p.heading != null && <Navigation size={26} />}
        </span>
      ) : p.label === 'SOS' ? (
        <span className="hazardShape lvl4">
          <Radio size={18} />
        </span>
      ) : (
        <span className={p.startPin ? 'pin trailStart' : 'pin'}>{p.startPin ? '⚑' : p.label}</span>
      )}
    </button>
  )
}
