import { expect, it } from 'vitest'
import { sms, dms, dd } from '../src/trail/coordinates'
it('handles DMS carry, hemispheres, zero and encoded SMS', () => {
  expect(dms(-12.999999, false)).toBe('13° 0′ 0″ W')
  expect(dd({ lat: 0, lon: 0 })).toBe('0.000000, 0.000000')
  expect(sms('+1 23', 'a & b', false)).toBe('sms:+123?body=a%20%26%20b')
})
