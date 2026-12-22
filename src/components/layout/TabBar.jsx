import { NavLink } from 'react-router-dom'
import { Map, UsersRound, Route, UserRound, Radio } from 'lucide-react'
import { useTranslation } from 'react-i18next'
const tabs = [
  ['map', Map],
  ['group', UsersRound],
  ['sos', Radio],
  ['routes', Route],
  ['profile', UserRound],
]
export default function TabBar() {
  const { t } = useTranslation()
  return (
    <nav className="tabs glass">
      {tabs.map(([key, Icon]) => (
        <NavLink
          key={key}
          end
          to={key === 'map' ? '/app' : '/app/' + key}
          className={({ isActive }) => key + (isActive ? ' chosen' : '')}
        >
          <span>
            <Icon size={24} strokeWidth={1.9} />
          </span>
          {t(key)}
        </NavLink>
      ))}
    </nav>
  )
}
