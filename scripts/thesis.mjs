import { chromium, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
const mock = process.argv.includes('--preview')
const dir = mock ? 'docs/screenshots/v4/ui' : 'docs/screenshots/thesis'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  for (const lang of mock ? ['en', 'kk', 'ru'] : ['en']) {
    const p = await browser.newPage({
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 2,
      locale: lang === 'kk' ? 'kk-KZ' : lang === 'ru' ? 'ru-RU' : 'en-GB',
      timezoneId: 'Asia/Almaty',
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      colorScheme: 'light',
      baseURL: process.env.SCREEN_URL || 'http://127.0.0.1:4175',
    })
    p.setDefaultTimeout(14000)
    p.on('pageerror', (e) => console.error(e.message.slice(0, 150)))
    await p.addInitScript((l) => {
      localStorage.lang = l
      localStorage.theme = 'light'
    }, lang)
    const go = async (path) => {
      await p.goto(path, { waitUntil: 'domcontentloaded' })
      await p.locator('main,.demoBar,.legacy').first().waitFor()
      await p.waitForTimeout(1300)
    }
    const preview = async (name) => {
      const path = 'public/preview/' + (lang === 'ru' ? '' : lang + '/')
      mkdirSync(path, { recursive: true })
      await sharp(await p.screenshot())
        .resize(460)
        .webp({ quality: 88 })
        .toFile(path + name + '.webp')
    }
    const shot = async (name, selector) => {
      if (selector)
        await p
          .locator(selector)
          .first()
          .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await p.waitForTimeout(400)
      await p.screenshot({
        path: dir + '/' + (mock ? lang + '-' : '') + name + '.png',
        animations: 'disabled',
      })
      const overflow = await p
        .locator('main,.viewport,.sheet[open]')
        .evaluateAll((all) => all.some((e) => e.scrollWidth > e.clientWidth + 3))
      console.log(lang, name, overflow ? 'OVERFLOW' : 'ok')
    }
    await go('/app')
    await p.locator('.mapFoot').waitFor()
    await p.waitForTimeout(2500)
    await shot('map')
    if (mock) await preview('map')
    if (lang === 'en') {
      await p.getByRole('button', { name: 'Report', exact: true }).click()
      await shot('report-guest')
      await p.getByRole('button', { name: 'Map pin', exact: true }).click()
      await shot('map-pick')
      await go('/app/routes')
      await p.locator('[data-track-report]').first().waitFor()
      await shot('routes')
      await shot('risk-weather', '.riskBand')
      await shot('reports', '[data-track-report]')
      await go('/trips')
      await shot('open-hikes')
      await shot('trail-feed', '#feed')
      await p.locator('#feed a[href*="report="]').first().click()
      await expect(p.getByText(/View report/)).toBeVisible()
      await p.waitForTimeout(2300)
      await shot('linked-map')
      await go('/app/profile')
      await shot('profile-guest')
      await go('/app/group')
      await shot('group-guest')
      await go('/catalog')
      await shot('catalog')
    }
    if (lang !== 'ru') {
      await go('/marketplace')
      await shot('services')
      await go('/challenges')
      await shot('challenges')
    }
    await p.evaluate(() => (sessionStorage.demo = '1'))
    await go('/app/group')
    await p.locator('.demoControls button').nth(0).click()
    await p.locator('.demoControls button').nth(1).click()
    await p.locator('.member').first().waitFor()
    await shot('group', '.member:nth-child(4)')
    if (mock) await preview('group')
    const tab = (i) => p.locator('.tabs a').nth(i).click()
    await tab(2)
    await p.locator('.hold').waitFor()
    await shot('sos')
    if (mock) await preview('sos')
    if (lang === 'en') {
      await tab(0)
      await p.locator('.mapFoot').waitFor()
      await p.waitForTimeout(1800)
      await p.getByRole('button', { name: 'Report', exact: true }).click()
      await p
        .getByRole('dialog')
        .getByRole('button', { name: /Rockfall/i })
        .click()
      await shot('report-form')
      await p.locator('.sheet textarea').evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p
        .locator('.sheet .stack')
        .first()
        .evaluate((e) => (e.scrollTop = e.scrollHeight))
      await shot('report-details')
      await expect
        .poll(() =>
          p.evaluate(
            () =>
              document.querySelector('.stickySend').getBoundingClientRect().top >=
              document.querySelector('.sheet .stack small').getBoundingClientRect().bottom,
          ),
        )
        .toBeTruthy()
      await p.locator('dialog header button').click()
      await tab(3)
      await shot('weekly-forecast', '.week')
      await tab(4)
      await shot('profile', '.statsGrid')
      await go('/admin')
      await shot('admin-map')
      await shot('moderation', 'article[id^=sample]')
      await shot('statistics', 'article.panel:last-child')
      await p.evaluate(() => sessionStorage.removeItem('demo'))
      await go('/')
      await shot('landing')
      await p.locator('#conditions').evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.locator('.explore').waitFor()
      await p.waitForTimeout(3200)
      await p
        .locator('.explore')
        .getByText(/Examples only/)
        .waitFor()
      await shot('live-overview', '.explore')
      await shot('faq', '#faq')
      await shot('installation', '#install')
    }
    await p.close()
  }
} finally {
  await browser.close()
}
