import { chromium, devices } from '@playwright/test'
import sharp from 'sharp'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ ...devices['Pixel 8'], deviceScaleFactor: 1, locale: 'ru-RU' })
  p.on('pageerror', (e) => console.log('error', e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 110))
  })
  await p.goto((process.env.SCREEN_URL || 'http://127.0.0.1:5173') + '/app', {
    waitUntil: 'domcontentloaded',
  })
  await p.locator('.maplibregl-canvas').waitFor()
  await p.waitForTimeout(6500)
  for (const type of ['vector', 'terrain']) {
    if (type === 'terrain') {
      await p.getByRole('button', { name: 'Наклон карты' }).click()
      await p.waitForTimeout(3500)
    }
    const img = await p.screenshot()
    await sharp(img)
      .webp({ quality: 89 })
      .toFile('docs/screenshots/v2/P3/' + type + '.webp')
  }
} finally {
  await b.close()
}
