import { preview, loadEnv } from 'vite'
import { chromium, expect } from '@playwright/test'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
const dir = 'docs/screenshots/v3/B'
mkdirSync(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4195, strictPort: true } })
const root = 'http://127.0.0.1:4195'
const browser = await chromium.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const p = await browser.newPage({
      colorScheme,
      locale: 'ru-RU',
      viewport: { width: 393, height: 852 },
      reducedMotion: 'reduce',
      geolocation: { latitude: 43.1609862, longitude: 77.0590779, accuracy: 7 },
      permissions: ['geolocation'],
      serviceWorkers: 'block',
    })
    const shot = async (name) =>
      sharp(await p.screenshot())
        .webp({ quality: 90 })
        .toFile(dir + '/' + colorScheme + '-' + name + '.webp')
    await p.goto(root + '/app/profile')
    const login = p.getByRole('button', { name: 'Войти по почте' })
    await login.waitFor()
    expect(await p.locator('html').evaluate((el) => el.classList.contains('dark'))).toBe(
      colorScheme === 'dark',
    )
    await login.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await shot('email')
    await p.goto(root + '/app/sos')
    await p.getByRole('button', { name: 'Обновить GPS' }).click()
    await expect(p.locator('a[href^="sms:"]')).toContainText('SMS с координатами')
    await expect(p.locator('a[href^="sms:"]')).toHaveAttribute('href', /43.160986/)
    await p.evaluate(() => scrollTo(0, 0))
    await p.waitForTimeout(500)
    await shot('sos')
    await p.close()
  }
  const { VITE_SUPABASE_URL: url } = loadEnv('development', process.cwd())
  if (url) {
    const r = await fetch(url + '/functions/v1/notify')
    const data = await r.json()
    expect(Object.keys(data)).toEqual(['key'])
    expect(Buffer.from(data.key, 'base64url').length).toBe(65)
    expect((await fetch(url + '/functions/v1/notify', { method: 'POST' })).status).toBe(403)
  }
} finally {
  await browser.close()
  await server.close()
}
