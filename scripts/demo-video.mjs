import { chromium, devices } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const baseURL = process.env.SCREEN_URL || 'http://127.0.0.1:4175'
const out = 'output/recording'
await mkdir(out, { recursive: true })
const browser = await chromium.launch()
try {
  const viewport = { width: 412, height: 890 }
  const context = await browser.newContext({
    ...devices['Pixel 8'],
    baseURL,
    locale: 'ru-RU',
    timezoneId: 'Asia/Almaty',
    deviceScaleFactor: 1,
    viewport,
    recordVideo: { dir: out, size: viewport },
    colorScheme: 'light',
  })
  const warm = await context.newPage()
  await warm.goto('/')
  await warm.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await warm.close()
  await context.setOffline(true)
  const page = await context.newPage()
  page.setDefaultTimeout(8500)
  const video = page.video()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.method() === 'POST') errors.push(r.url())
  })
  const wait = (n = 2600) => page.waitForTimeout(n)
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const tab = async (name) => {
    await page.locator('.tabs').getByText(name, { exact: true }).click()
    await wait(450)
  }
  const scroll = async (selector) => {
    await page
      .locator(selector)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    await wait(3250)
  }
  const next = async (index) => {
    await btn('Дальше').click()
    await page.locator('.stage' + index).waitFor()
    console.log(await page.locator('.demoStatus').innerText())
    await wait(3100)
  }
  await page.goto('/')
  await btn('Демо').waitFor()
  assert.equal(await page.evaluate(() => navigator.onLine), false)
  await wait(2500)
  await btn('Демо').click()
  await btn('Пауза').click()
  await wait()
  await next(1)
  await tab('Группа')
  await wait()
  await scroll('.member:nth-child(4)')
  await scroll('.checkRail')
  await tab('Карта')
  await next(2)
  await next(3)
  await page.locator('.hazardPoint').first().click()
  await page.getByRole('dialog').waitFor()
  await wait()
  await btn('Закрыть').click()
  await tab('Маршруты')
  await wait(1800)
  await scroll('.riskBand')
  await scroll('.week')
  await tab('Карта')
  await next(4)
  await tab('SOS')
  await wait(3500)
  assert.equal(await page.locator('a[href^="tel:"],a[href^="sms:"]').count(), 0)
  await next(5)
  await tab('Группа')
  await scroll('.systemEvent:nth-of-type(3)')
  await next(6)
  await tab('Профиль')
  await page.locator('.statsGrid').waitFor()
  await wait(3000)
  assert.deepEqual(errors, [])
  await page.close()
  await context.close()
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    await video.path(),
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '19',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    'docs/demo.mp4',
  ])
} finally {
  await browser.close()
}
