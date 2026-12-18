import { useTranslation } from 'react-i18next'
import { languages } from './i18n'
import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
export default function Controls() {
  const { t, i18n } = useTranslation()
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  return (
    <div className="row controls">
      <select
        aria-label="Language"
        value={i18n.language}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
      >
        {languages.map((l) => (
          <option key={l} value={l}>
            {l === 'kk' ? 'KZ' : l.toUpperCase()}
          </option>
        ))}
      </select>
      <button
        className="icon"
        aria-label={t('theme')}
        onClick={() => {
          localStorage.setItem('theme', dark ? 'light' : 'dark')
          window.dispatchEvent(new Event('theme'))
          setDark(!dark)
        }}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
    </div>
  )
}
