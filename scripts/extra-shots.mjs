import { chromium, expect } from '@playwright/test'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    locale: 'en-GB',
    timezoneId: 'Asia/Almaty',
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    colorScheme: 'light',
    baseURL: 'http://127.0.0.1:4175',
  })
  p.setDefaultTimeout(14000)
  await p.addInitScript(() => {
    localStorage.lang = 'en'
    localStorage.theme = 'light'
  })
  const shot = async (name, locator) => {
    if (locator) await locator.first().evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await p.waitForTimeout(450)
    await p.screenshot({ path: 'docs/screenshots/thesis/' + name + '.png' })
    console.log(name)
  }
  const btn = (name) => p.getByRole('button', { name })
  const close = () => p.locator('dialog header button').click()
  const tab = (i) => p.locator('.tabs a').nth(i).click()
  await p.goto('/app')
  await p
    .getByText(/Examples only/)
    .first()
    .waitFor()
  await p.waitForTimeout(2400)
  await btn('Layers').click()
  await shot('map-layers')
  await close()
  await btn(/Nearby/).click()
  await p.locator('[data-report]').first().click()
  await shot('hazard-detail')
  await close()
  await btn(/Daily digest/).click()
  await p.locator('dialog h2').last().waitFor()
  await expect(p.locator('dialog')).toContainText(/\d+\/100/, { timeout: 20000 })
  await shot('daily-digest')
  await close()
  await tab(3)
  await shot('offline-package', btn(/Download offline/))
  await shot('pre-hike-review', p.getByRole('heading', { name: 'Pre-hike review' }))
  await p.evaluate(() => (sessionStorage.demo = '1'))
  await p.goto('/app/group')
  await p.locator('.demoControls button').first().click()
  await p.locator('.demoControls button').nth(1).click()
  await shot('checkpoints', p.locator('.checkRail'))
  await tab(2)
  await p.locator('.sosPage details summary').first().click()
  await shot('first-aid', p.locator('.sosPage details[open]'))
  await p.locator('.sosPage h1').evaluate((e) => e.scrollIntoView())
  await p.locator('.hold').focus()
  await p.keyboard.down('Space')
  await p.locator('.sosPage article strong.danger').first().waitFor()
  await p.keyboard.up('Space')
  await shot('sos-active', p.locator('.sosPage h1'))
  await expect(p.locator('a[href="tel:112"]')).toHaveCount(0)
  await p.evaluate(() => sessionStorage.removeItem('demo'))
  await p.goto('/app/sos')
  await expect(p.locator('a[href="tel:112"]')).toBeVisible()
  await shot('manual-emergency')
} finally {
  await b.close()
}
