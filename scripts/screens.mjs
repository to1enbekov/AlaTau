import { chromium, devices } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
const browser = await chromium.launch()
const base = process.env.SCREEN_URL || 'http://127.0.0.1:4175'
const errors = []
try {
  for (const theme of ['light', 'dark']) {
    const path = 'docs/screenshots/' + theme + '/'
    await mkdir(path, { recursive: true })
    const page = await browser.newPage({
      ...devices['Pixel 8'],
      viewport: { width: 412, height: 890 },
      deviceScaleFactor: 1.5,
      locale: 'ru-RU',
      timezoneId: 'Asia/Almaty',
      colorScheme: theme,
      reducedMotion: 'reduce',
    })
    const list = []
    page.setDefaultTimeout(8500)
    page.on('pageerror', (e) => errors.push([page.url(), e.message]))
    const open = async (url) => {
      await page.goto(base + url, { waitUntil: 'domcontentloaded' })
      await page.locator('main,.legacy').first().waitFor()
      await page.waitForTimeout(300)
    }
    const button = (name) => page.getByRole('button', { name, exact: true })
    async function shot(name) {
      await page.locator('.skeleton').waitFor({ state: 'hidden' })
      await page.waitForTimeout(380)
      const overflow = await page
        .locator('main,.viewport,.sheet[open]')
        .evaluateAll((els) =>
          els
            .filter((el) => el.scrollWidth > el.clientWidth + 3)
            .map((el) => [el.tagName, el.clientWidth, el.scrollWidth]),
        )
      if (overflow.length) console.log('overflow', theme, name, overflow)
      const image = await page.screenshot({ animations: 'disabled', timeout: 12000 })
      await sharp(image)
        .webp({ quality: 88 })
        .toFile(path + name + '.webp')
      list.push({
        input: await sharp(image).resize(155, 335).png().toBuffer(),
        left: (list.length % 6) * 160,
        top: Math.floor(list.length / 6) * 340,
      })
    }
    await open('/')
    await shot('landing')
    await page.locator('.hero a[href="#install"]').click()
    await button('iOS').click()
    await page.getByPlaceholder('Задайте вопрос').waitFor()
    await page
      .locator('#install')
      .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await shot('ios')
    await button('Android').click()
    await shot('android')
    await button('Telegram').click()
    await shot('telegram')
    await open('/app/group')
    await shot('group-create')
    await open('/app/sos')
    await shot('sos')
    await open('/app/routes')
    await page.locator('summary').first().click()
    await page
      .locator('summary')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('tracker')
    await open('/app/profile')
    await shot('profile')
    await button('Демо').click()
    await button('Пауза').click()
    await shot('map')
    await button('Слои карты').click()
    await shot('layers')
    await button('Закрыть').click()
    await button('Сообщить').click()
    await button('Камнепад').click()
    await shot('report')
    await button('Закрыть').click()
    const next = () => button('Дальше').click()
    const tab = (name) => page.locator('.tabs').getByText(name, { exact: true }).click()
    await next()
    await tab('Группа')
    await shot('group-split')
    await button('Карточка похода').click()
    await shot('hike-card')
    await button('Закрыть').click()
    await page.getByRole('heading', { name: 'Чат' }).scrollIntoViewIfNeeded()
    await shot('chat')
    await next()
    await next()
    await tab('Карта')
    await shot('rockfall')
    await page.getByText('Рядом · 1').click()
    await shot('reports')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Камнепад/ })
      .click()
    await shot('vote')
    await button('Закрыть').click()
    await page
      .getByText(/Сводка дня/)
      .first()
      .click()
    await page.getByPlaceholder('Задайте вопрос').waitFor()
    await shot('guide')
    await button('Закрыть').click()
    await tab('Маршруты')
    await shot('routes')
    await page
      .getByRole('heading', { name: /Индекс риска/ })
      .evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await shot('risk')
    await next()
    await tab('SOS')
    await shot('sos-event')
    await page.getByText('Первая помощь', { exact: true }).scrollIntoViewIfNeeded()
    await page.locator('summary').first().click()
    await shot('aid')
    await tab('Профиль')
    await page.getByRole('link', { name: 'Модерация' }).click()
    await shot('admin')
    await page
      .getByRole('heading', { name: /Статистика/ })
      .evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await shot('analytics')
    await button('Завершить демо').click()
    await page.waitForURL(base + '/')
    await open('/catalog')
    await page.waitForTimeout(600)
    await shot('catalog')
    await page.locator('.legacy').getByText('Пик Фурманова', { exact: true }).first().click()
    await shot('trail-detail')
    await open('/trip-builder/1')
    await shot('trip-builder')
    await open('/marketplace')
    for (const [name, k] of [
      ['Гиды', 'guides'],
      ['Снаряжение', 'gear'],
      ['Трансферы', 'transfers'],
      ['Жильё', 'housing'],
    ]) {
      await button(name).click()
      await shot(k)
    }
    for (const [url, name] of [
      ['/trips', 'events'],
      ['/challenges', 'challenges'],
      ['/profile', 'market-profile'],
      ['/booking-history', 'bookings'],
      ['/notifications', 'notifications'],
      ['/settings', 'settings'],
      ['/seller', 'seller'],
      ['/trip/demo-2', 'trip-detail'],
      ['/payment/demo-2', 'payment'],
    ]) {
      await open(url)
      await shot(name)
    }
    await open('/booking-history')
    await page.getByText('Айгерим Турсын').first().click()
    await shot('booking-detail')
    await sharp({
      create: { width: 960, height: Math.ceil(list.length / 6) * 340, channels: 3, background: '#d4dbda' },
    })
      .composite(list)
      .png()
      .toFile('../review-' + theme + '.png')
    console.log(theme, list.length)
    await page.close()
  }
} finally {
  await browser.close()
}
if (errors.length) throw Error(JSON.stringify(errors))
