import { useTranslation } from 'react-i18next'
import Controls from '../Controls'
export default function Header() {
  const { t } = useTranslation()
  return (
    <header className="landBar">
      <a href="#top" className="brand">
        <img width="34" height="34" alt="" src="/icon-192.png" />
        AlaTau
      </a>
      <nav aria-label={t('overview')}>
        {['how', 'risk', 'faq', 'about'].map((id) => (
          <a key={id} href={'#' + id}>
            {t(id)}
          </a>
        ))}
      </nav>
      <Controls />
    </header>
  )
}
