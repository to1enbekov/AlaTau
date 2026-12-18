import { chromium, devices } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
const phase = process.argv[2] || 'P0',
  root = 'docs/screenshots/v2/' + phase
await mkdir(root, { recursive: true })
const b = await chromium.launch()
const panels = [],
  errors = []
try {
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({
      ...devices['Pixel 8'],
      deviceScaleFactor: 1,
      viewport: { width: 412, height: 890 },
      locale: 'ru-RU',
      timezoneId: 'America/New_York',
      colorScheme: theme,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      baseURL: process.env.SCREEN_URL || 'http://127.0.0.1:5173',
    })
    p.setDefaultTimeout(15000)
    await p.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }))
    p.on('pageerror', (e) => errors.push(e.message))
    const btn = (name) => p.getByRole('button', { name, exact: true })
    async function open(path, demo = false) {
      await p.goto('/')
      await p.evaluate((v) => sessionStorage.setItem('demo', v ? '1' : '0'), demo)
      await p.goto(path, { waitUntil: 'domcontentloaded' })
      await p.locator('main,.legacy').first().waitFor()
      if (demo) await p.locator('.demoControls button').first().click()
    }
    async function shot(id, selector) {
      if (selector)
        await p
          .locator(selector)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await p.waitForTimeout(450)
      const overflow = await p
        .locator('main,.viewport,.sheet[open]')
        .evaluateAll((es) =>
          es.filter((e) => e.scrollWidth > e.clientWidth + 3).map((e) => e.tagName + ':' + e.scrollWidth),
        )
      if (overflow.length) errors.push([id, overflow])
      const img = await p.screenshot({ animations: 'disabled' })
      await sharp(img)
        .webp({ quality: 87 })
        .toFile(root + '/' + theme + '-' + id + '.webp')
      panels.push(await sharp(img).resize(145, 313).png().toBuffer())
    }
    if (phase === 'P0') {
      await open('/app/routes')
      await p.waitForTimeout(1800)
      await shot('weather', '.riskBand')
      await open('/admin', true)
      await shot('admin')
      await shot('charts', 'article.panel:last-child')
      await open('/app', true)
      await btn('Завершить демо').click()
      await p.waitForURL('**/')
      await p.locator('#install').scrollIntoViewIfNeeded()
      await p.locator('.explore').waitFor()
      await shot('examples', '.explore .panel')
    }
    if (phase === 'P1') {
      await open('/catalog')
      await p
        .locator('.trailCard img')
        .first()
        .evaluate((img) => img.decode())
      await shot('catalog')
      await p.getByText('Кольсай I — II', { exact: true }).click()
      await p.locator('.art').waitFor()
      await shot('kolsai')
      await open('/app/routes')
      await btn('Пик Фурманова').click()
      await shot('furmanov')
    }
    if (phase === 'P2') {
      await open('/app/group')
      await shot('timing')
      await btn('Начало похода').click()
      await shot('picker')
      await btn('Закрыть').click()
      await open('/app/routes')
      await shot('units')
      await open('/app/group', true)
      await btn('Дальше').click()
      await shot('lag', '.panel:nth-of-type(2)')
    }
    if (phase === 'P3' || phase === 'P5' || phase === 'preview') {
      await open('/app', true)
      await p.waitForTimeout(300)
      await btn('Дальше').click()
      await shot('map')
      await btn('Дальше').click()
      await shot('rockfall')
      await btn('Сообщить').click()
      await p.getByRole('dialog').getByRole('button', { name: 'Камнепад', exact: true }).click()
      await shot('report')
      await btn('Закрыть').click()

      const tab = (name) => p.locator('.tabs').getByText(name, { exact: true }).click()
      await tab('Группа')
      await p.locator('.member').first().waitFor()
      await shot('group')
      await shot('members', '.member:nth-child(4)')
      await shot('chat', '.systemEvent')
      await tab('Профиль')
      await p.locator('.statsGrid').waitFor()
      await shot('profile')
      await shot('settings', '.preferences')
      await open('/app/group')
      await shot('create')
      if (phase === 'P5') {
        await open('/admin', true)
        await shot('moderation')
        await open('/app/routes', true)
        await shot('risk', '.riskBand')
        await open('/app/sos', true)
        await shot('sos')
        await open('/catalog')
        await shot('catalog')
      }
      if (phase === 'preview') {
        await open('/app/sos', true)
        await shot('sos')
        await p.close()
        continue
      }
      await open('/')
      await shot('hero')
      await shot('devices', '.pillars')
      await p.locator('#faq').scrollIntoViewIfNeeded()
      await p.locator('.explore').waitFor()
      await p.locator('#faq summary').first().click()
      await shot('faq', '#faq')
    }
    if (phase === 'P4') {
      await open('/trips')
      await shot('people')
      const first = p.locator('article').first()
      await first.locator('input').fill('Асем')
      await first.getByRole('button', { name: 'Подать заявку' }).click()
      await shot('application')
      await shot('feed', '#feed')
      await open('/app/group', true)
      await btn('Открыть набор').click()
      await shot('leader', '.panel:has(button:text-is("Принять"))')
      await open('/app/routes', true)
      await shot('week', '.week')
      await p.evaluate(() => localStorage.setItem('lang', 'kk'))
      await p.reload()
      await p.locator('.week').waitFor()
      await shot('kazakh', '.week')
      await open('/marketplace')
      await p.getByRole('heading', { name: 'Қызметтер' }).waitFor()
      await shot('services-kk')
      await open('/app/profile', true)
      await shot('profile-kk')
      await open('/app/group', true)
      await shot('group-kk', '.member:nth-child(4)')
    }
    // scenes
    await p.close()
  }
} finally {
  await b.close()
}
const cols = Math.min(6, panels.length / 2)
await sharp({
  create: {
    width: cols * 148,
    height: Math.ceil(panels.length / cols) * 316,
    channels: 3,
    background: '#a8b3b1',
  },
})
  .composite(panels.map((input, i) => ({ input, left: (i % cols) * 148, top: Math.floor(i / cols) * 316 })))
  .png()
  .toFile('../' + phase + '.png')
if (errors.length) throw Error(JSON.stringify(errors))
