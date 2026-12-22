import { chromium, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
const dir = 'docs/screenshots/v3/D'
mkdirSync(dir, { recursive: true })
const baseURL = process.env.SCREEN_URL || 'http://127.0.0.1:4175'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  for (const theme of ['light', 'dark']) {
    const p = await browser.newPage({
      baseURL,
      colorScheme: theme,
      timezoneId: 'Asia/Almaty',
      locale: 'ru-RU',
      viewport: { width: 412, height: 890 },
      serviceWorkers: 'block',
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(22000)
    p.on('pageerror', (e) => errors.push(e.message))
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const tab = (name) => p.locator('.tabs').getByText(name, { exact: true }).click()
    const shot = async (name, selector) => {
      if (selector)
        await p
          .locator(selector)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await p.waitForTimeout(550)
      if (
        await p
          .locator('main,.viewport,.sheet[open]')
          .evaluateAll((all) => all.some((e) => e.scrollWidth > e.clientWidth + 3))
      )
        errors.push('Overflow on ' + name)
      const img = await p.screenshot({ animations: 'disabled' })
      await sharp(img)
        .webp({ quality: 91 })
        .toFile(dir + '/' + theme + '-' + name + '.webp')
      if (process.argv.includes('--preview') && theme === 'light' && ['map', 'group', 'sos'].includes(name))
        await sharp(img)
          .webp({ quality: 90 })
          .toFile('public/preview/' + name + '.webp')
      console.log(theme, name)
    }
    await p.goto('/app')
    await p.locator('.maplibregl-canvas').waitFor()
    await p
      .getByText(/Учебные отметки/)
      .first()
      .waitFor()
    await p.waitForTimeout(6000)
    const overlaps = await p.evaluate(() => {
      const bottom = document.querySelector('.mapFoot').getBoundingClientRect().top
      return [...document.querySelectorAll('.maplibregl-marker')].filter((m) => {
        const r = m.getBoundingClientRect()
        return (
          r.left < innerWidth &&
          r.right > 0 &&
          r.bottom > bottom &&
          r.top < innerHeight &&
          getComputedStyle(m).visibility === 'visible'
        )
      }).length
    })
    expect(overlaps).toBe(0)
    await shot('map')
    await tab('Маршруты')
    await p.locator('[data-track-report]').first().waitFor()
    const count = await p.locator('[data-track-report]').count()
    await expect(p.getByText('Сообщений на треке · ' + count, { exact: false }).first()).toBeVisible()
    await p
      .locator('.weekGrid')
      .waitFor({ timeout: 15000 })
      .catch(() => {})
    await shot('weather', '.riskBand')
    await shot('reports', '[data-track-report]')
    await p.goto('/')
    await btn('Демо').click()
    await btn('Пауза').click()
    await btn('Дальше').click()
    await tab('Группа')
    await p.locator('.member').first().waitFor()
    await shot('start')
    await shot('group', '.member:nth-child(4)')
    await shot('checkpoints', '.checkRail')
    await btn('Дальше').click()
    await tab('Карта')
    await p.locator('.maplibregl-canvas').waitFor()
    await p.waitForTimeout(3700)
    await shot('rockfall')
    await btn('Сообщить').click()
    await p.getByRole('dialog').getByRole('button', { name: 'Камнепад', exact: true }).click()
    await shot('report')
    await btn('Закрыть').click()
    await tab('SOS')
    await p.locator('.hold').waitFor()
    await shot('sos')
    await tab('Маршруты')
    await shot('week', '.week')
    await tab('Профиль')
    await shot('profile', '.statsGrid')
    await p.goto('/admin')
    await shot('moderation', 'article[id^=sample]')
    await p.evaluate(() => sessionStorage.removeItem('demo'))
    await p.goto('/')
    await p.locator('.hero').waitFor()
    await shot('hero')
    await p.setViewportSize({ width: 1320, height: 850 })
    await p.locator('.features').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await p.locator('.phoneFrame img').evaluateAll((img) => Promise.all(img.map((i) => i.decode())))
    await shot('devices', '.features')
    await p.close()
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
