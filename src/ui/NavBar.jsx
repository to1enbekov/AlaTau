import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft } from 'lucide-react'
export default function NavBar({ title, subtitle, back = '/app/profile', action }) {
  const { t } = useTranslation(),
    navigate = useNavigate()
  // A shared link opens without history: go to the parent screen instead of leaving the app.
  const leave = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back, { replace: true }))
  return (
    <header className="navBar glass">
      <button type="button" className="navBack" aria-label={t('back')} onClick={leave}>
        <ChevronLeft size={26} />
      </button>
      <h1>
        {title}
        {subtitle && <small>{subtitle}</small>}
      </h1>
      <div className="navAction">{action}</div>
    </header>
  )
}
