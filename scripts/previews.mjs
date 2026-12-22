// Обновляет снимки телефонов на лендинге: public/preview/{,kk/,en/}{map,group,sos}.webp.
// Снимает демо-режим из готовой сборки: npm run build && node scripts/previews.mjs
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
async function capture(lang) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    timezoneId: 'Asia/Almaty',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    colorScheme: 'light',
  })
  await page.addInitScript((l) => {
    localStorage.setItem('lang', l)
    if (!sessionStorage.getItem('demo')) sessionStorage.setItem('demo', '0')
  }, lang)
  const folder = 'public/preview/' + (lang === 'ru' ? '' : lang + '/')
  mkdirSync(folder, { recursive: true })
  const save = async (name) =>
    sharp(await page.screenshot())
      .resize(600)
      .webp({ quality: 84 })
      .toFile(folder + name + '.webp')
  await page.goto(base + '/app')
  await page.locator('.maplibregl-canvas').waitFor()
  await page.waitForTimeout(9000)
  await save('map')
  await page.goto(base + '/app/sos')
  await page.waitForTimeout(1200)
  await save('sos')
  await page.evaluate(() => sessionStorage.setItem('demo', '1'))
  await page.goto(base + '/app/group')
  await page.locator('.demoBar').waitFor()
  await page.locator('.demoControls button >> nth=1').click()
  await page.waitForTimeout(1500)
  await page
    .locator('.page > section', { has: page.locator('.face') })
    .first()
    .evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.waitForTimeout(400)
  await save('group')
  await page.close()
  console.log(lang, 'ok')
}
await Promise.all(['ru', 'kk', 'en'].map(capture))
await browser.close()
await server.close()
process.exit(0)
