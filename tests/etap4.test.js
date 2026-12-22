import { it, expect } from 'vitest'
import { authError, callbackError } from '../src/trail/authErrors'
import { risk } from '../src/trail/risk'
import { reputation } from '../src/trail/hazards'
it('handles auth failures from hash, query, rate limits and offline sessions', () => {
  expect(callbackError('', '#error=access_denied&error_code=otp_expired')).toBe('otpExpired')
  expect(callbackError('?error_code=otp_expired', '')).toBe('otpExpired')
  expect(callbackError('?auth=expired', '')).toBe('otpExpired')
  expect(authError({ status: 429 })).toBe('otpLimit')
  expect(authError({ message: 'Failed to fetch' })).toBe('otpOffline')
  expect(authError({ message: 'invalid token' }, true)).toBe('otpWrong')
  expect(authError({ code: 'otp_expired', message: 'Token has expired or is invalid' }, true)).toBe(
    'otpWrong',
  )
})
it('discounts unverified distant observations and excludes examples', () => {
  const track = {
    line: [
      [77, 43, 1200],
      [77.1, 43, 1300],
    ],
    hours: 1,
    difficulty: 1,
  }
  const data = {
    lon: 77,
    lat: 43,
    kind: 'ice',
    created_at: new Date(0).toISOString(),
    expires_at: new Date(3600000).toISOString(),
    status: 'new',
    severity: 2,
  }
  const score = (extra) => risk({ track, reports: [{ ...data, ...extra }], start: 0 }).factors.hazards
  expect(score({})).toBe(20)
  expect(score({ is_remote: true })).toBe(7)
  expect(score({ is_remote: true, status: 'confirmed' })).toBe(20)
  expect(score({ example: true })).toBe(0)
  expect(reputation(50, 'new', 'confirmed', true)).toBe(51)
  expect(reputation(50, 'new', 'closed', true)).toBe(48)
})
