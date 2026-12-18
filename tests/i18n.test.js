import { it, expect } from 'vitest'
import { phrases } from '../src/phrases'
it('has a nonempty RU, KK and EN translation for each phrase', () => {
  for (const [key, row] of Object.entries(phrases)) {
    expect(row, key).toHaveLength(3)
    expect(
      row.every((s) => typeof s === 'string' && s.trim()),
      key,
    ).toBe(true)
  }
})
