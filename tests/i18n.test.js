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

it('translates every literal UI key including aria labels', () => {
  const files = import.meta.glob(
    [
      '../src/trail/*.{js,jsx}',
      '../src/ui/*.jsx',
      '../src/landing/*.jsx',
      '../src/pages/*.jsx',
      '../src/components/layout/TabBar.jsx',
    ],
    { eager: true, query: '?raw', import: 'default' },
  )
  expect(Object.keys(files).length).toBeGreaterThan(20)
  for (const [file, content] of Object.entries(files)) {
    for (const [, key] of content.matchAll(/\bt\(\s*['"]([A-Za-z0-9_]+)['"]\s*[,)]/g))
      expect(phrases[key], file + ' ' + key).toHaveLength(3)
  }
})
