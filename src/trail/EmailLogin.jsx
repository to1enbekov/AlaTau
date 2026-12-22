import { useState, useEffect, useRef } from 'react'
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
  const codeInput = useRef(null)
  const seconds = Math.max(0, Math.ceil((until - time) / 1000))
  useEffect(() => {
    if (!seconds) return
    const timer = setTimeout(() => tick(Date.now()), 1000)
    return () => clearTimeout(timer)
  }, [time, seconds])
  useEffect(() => {
    if (address && !busy) codeInput.current?.focus()
  }, [address, busy])
  function showCode(target) {
    sessionStorage.setItem('otpAddress', target)
    change(target)
    enter('')
    fail('')
  }
  async function handle(verify) {
    if (busy || (!verify && seconds)) return
    if (!navigator.onLine) return fail('otpOffline')
    fail('')
    wait(true)
    try {
      const db = remote()
      for (const key of ['contact', 'join']) if (params.has(key)) sessionStorage.setItem(key, params.get(key))
      if (verify) {
        if (!/^[0-9]{6}$/.test(token)) return fail('otpWrong')
        const { data, error } = await db.auth.verifyOtp({
          email: address,
          token,
          type: 'email',
        })
        if (error) throw error
        if (!data.session) return fail('otpError')
        sessionStorage.removeItem('otpAddress')
        localStorage.removeItem('otpUntil')
        return
      }
      const target = address || email.trim()
      const { error } = await db.auth.signInWithOtp({
        email: target,
        options: {
          shouldCreateUser: true,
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
      showCode(target)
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
          <strong id="email-code-label">{t('otpSent', { email: address })}</strong>
          <input
            key="code"
            ref={codeInput}
            aria-describedby="email-code-label"
            aria-label={t('otpPrompt')}
            placeholder={t('otpPrompt')}
            value={token}
            disabled={busy}
            onChange={(e) => {
              const digits = e.target.value.replace(/[\s-]/g, '')
              if (!/^[0-9]{0,6}$/.test(digits)) {
                enter('')
                fail('otpWrong')
                return
              }
              enter(digits)
              fail('')
            }}
            inputMode="numeric"
            enterKeyHint="done"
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
          <details>
            <summary className="disclosure">{t('otpHelp')}</summary>
            <small>{t('linkBackup')}</small>
          </details>
        </>
      ) : (
        <>
          <strong>{t('otpTitle')}</strong>
          <input
            key="email"
            type="email"
            value={email}
            autoComplete="email"
            autoCapitalize="none"
            disabled={busy}
            onChange={(e) => {
              setEmail(e.target.value)
              fail('')
            }}
            required
            placeholder="Email"
            aria-label="Email"
          />
          <button className="btn primary" disabled={busy || seconds > 0}>
            {t('otpSend')} {seconds > 0 ? ' · ' + seconds : ''}
          </button>
          <button
            type="button"
            className="btn tint"
            disabled={busy}
            onClick={(e) => {
              if (e.currentTarget.form.reportValidity()) showCode(email.trim())
            }}
          >
            {t('otpAlready')}
          </button>
        </>
      )}
      {error && <p role="alert">{t(error)}</p>}
    </form>
  )
}
