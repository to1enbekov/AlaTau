export function authError(e, verify = false) {
  const m = [e?.code, e?.message, e?.error, e?.error_code, e?.error_description, e?.auth].join(' ')
  if (e?.status === 429 || /rate.limit|too many/i.test(m)) return 'otpLimit'
  if (/fetch|network|offline|timeout|connection/i.test(m)) return 'otpOffline'
  if (/expired/i.test(m) && !(verify && /invalid or has expired/i.test(m))) return 'otpExpired'
  if (/email.*invalid|invalid.*email/i.test(m)) return 'badEmail'
  return verify || /invalid.*(otp|token)/i.test(m) ? 'otpWrong' : 'otpError'
}
export function callbackError(search, hash) {
  for (const s of [hash.slice(1), search]) {
    const p = new URLSearchParams(s)
    if (p.has('error') || p.has('error_code') || p.get('auth') === 'expired')
      return authError(Object.fromEntries(p))
  }
  return ''
}
