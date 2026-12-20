import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { appOrigin } from './links'
import { remote } from './state'
import { authError, callbackError } from './authErrors'
export default function EmailLogin({ params }) {
  const { t } = useTranslation()
  const [address, change] = useState(() => sessionStorage.getItem('otpAddress') || '')
  const [email, setEmail] = useState(address)
  const [token, enter] = useState('')
  const [error, fail] = useState(() => callbackError(location.search, location.hash))
  const [busy, wait] = useState(false)
  const [until, setUntil] = useState(() => Number(localStorage.getItem('otpUntil')) || 0)
  const [time, tick] = useState(() => Date.now())
  const seconds = Math.max(0, Math.ceil((until - time) / 1000))
  useEffect(() => {
    if (!until) return
    const interval = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(interval)
  }, [until])
  async function handle(verify) {
    if (busy || (!verify && seconds)) return
    if (!navigator.onLine) return fail('otpOffline')
    fail('')
    wait(true)
    try {
      const db = remote()
      if (verify) {
        const { error } = await db.auth.verifyOtp({ email: address, token, type: 'email' })
        if (error) throw error
        sessionStorage.removeItem('otpAddress')
        localStorage.removeItem('otpUntil')
        return
      }
      for (const key of ['contact', 'join']) if (params.has(key)) sessionStorage.setItem(key, params.get(key))
      const target = address || email.trim()
      const { error } = await db.auth.signInWithOtp({
        email: target,
        options: {
          emailRedirectTo:
            appOrigin +
            '/app/profile' +
            (window.Capacitor?.isNativePlatform?.() ? '/native' : location.search),
        },
      })
      if (error) throw error
      const next = Date.now() + 60000
      localStorage.setItem('otpUntil', String(next))
      tick(Date.now())
      setUntil(next)
      sessionStorage.setItem('otpAddress', target)
      change(target)
      enter('')
    } catch (e) {
      fail(authError(e, verify))
    } finally {
      wait(false)
    }
  }
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        handle(!!address)
      }}
    >
      {address ? (
        <>
          <strong>{t('otpSent', { email: address })}</strong>
          <input
            aria-label={t('otpPrompt')}
            placeholder={t('otpPrompt')}
            value={token}
            onChange={(e) => enter(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            pattern="[0-9]{6}"
          />
          <button className="btn primary" disabled={busy || token.length !== 6}>
            {t('otpVerify')}
          </button>
          <button
            className="btn tint"
            type="button"
            disabled={busy || seconds > 0}
            onClick={() => handle(false)}
          >
            {t('otpResend')} {seconds > 0 ? ' · ' + seconds : ''}
          </button>
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => {
              sessionStorage.removeItem('otpAddress')
              change('')
              enter('')
              fail('')
            }}
          >
            {t('changeEmail')}
          </button>
        </>
      ) : (
        <>
          <input
            type="email"
            value={email}
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Email"
            aria-label="Email"
          />
          <button className="btn tint" disabled={busy || seconds > 0}>
            {t('otpSend')} {seconds > 0 ? ' · ' + seconds : ''}
          </button>
        </>
      )}
      {error && <p role="alert">{t(error)}</p>}
      <small>{t('linkBackup')}</small>
    </form>
  )
}
