import { preview } from 'vite'
import { webkit, devices, expect } from '@playwright/test'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
const dir = 'docs/screenshots/v3/C'
mkdirSync(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } })
const root = 'http://127.0.0.1:4196'
const browser = await webkit.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const ctx = await browser.newContext({
      ...devices['iPhone 15'],
      locale: 'ru-RU',
      colorScheme,
      reducedMotion: 'reduce',
    })
    const page = await ctx.newPage()
    const shot = async (name) =>
      sharp(await page.screenshot({ scale: 'css' }))
        .webp({ quality: 92 })
        .toFile(dir + '/' + colorScheme + '-' + name + '.webp')
    await page.goto(root)
    await page.locator('.iosSteps').waitFor()
    await page.locator('#install').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.waitForTimeout(550)
    await shot('install')
    await ctx.setOffline(true)
    await page.goto(root + '/app/sos', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('a[href="tel:112"]')).toBeVisible()
    await page.waitForTimeout(450)
    await shot('offline')
    await ctx.close()
  }
} finally {
  await browser.close()
  await server.close()
}
