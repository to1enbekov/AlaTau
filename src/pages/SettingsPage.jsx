import { marketText } from '../marketText'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import NavBar from '../ui/NavBar'
import DeleteAccount from '../trail/DeleteAccount'
import { useAuth } from '../context/AuthContext'
import { updateProfile } from '../services/user'
import { notify, attempt } from '../trail/state'
const fields = [
  ['first_name', 'Имя', { autoComplete: 'given-name' }],
  ['last_name', 'Фамилия', { autoComplete: 'family-name' }],
  ['username', 'Username', { pattern: '[a-zA-Z0-9_]{2,40}', title: 'a–z, 0–9, _', autoCapitalize: 'none' }],
  ['phone', 'Телефон', { type: 'tel', pattern: '[+]?[0-9]{7,15}', placeholder: '+77771234567' }],
]
export default function SettingsPage() {
  const { t } = useTranslation(),
    { user, setUser } = useAuth(),
    [saving, wait] = useState(false)
  async function save(form) {
    const values = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [key, value.trim() || null]),
    )
    wait(true)
    try {
      setUser(await updateProfile(user.id, values))
      notify(marketText('Сохранено'))
    } finally {
      wait(false)
    }
  }
  return (
    <main className="page stack">
      <NavBar title={t('editProfile')} />
      {user ? (
        <>
          <form
            className="panel stack"
            onSubmit={(e) => {
              e.preventDefault()
              attempt(() => save(e.currentTarget))
            }}
          >
            {fields.map(([name, label, props]) => (
              <label className="stack" key={name}>
                {marketText(label)}
                <input name={name} maxLength={80} defaultValue={user[name] || ''} {...props} />
              </label>
            ))}
            <small>{t('publicName')}</small>
            <button className="btn primary" disabled={saving}>
              {saving ? marketText('Сохранение...') : marketText('Сохранить')}
            </button>
          </form>
          <DeleteAccount />
        </>
      ) : (
        <div className="empty">
          <UserRound size={44} strokeWidth={1.4} />
          <b>{marketText('Авторизуйтесь')}</b>
          <span>{marketText('Войдите в профиль по email')}</span>
          <Link className="btn primary" to="/app/profile">
            {t('login')}
          </Link>
        </div>
      )}
    </main>
  )
}
