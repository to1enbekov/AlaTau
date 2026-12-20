import { chromium, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const folder = 'docs/screenshots/v4/guest'
mkdirSync(folder, { recursive: true })
const b = await chromium.launch()
try {
  const p = await b.newPage({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    timezoneId: 'Asia/Almaty',
  })
  await p.addInitScript(() => {
    localStorage.lang = 'en'
    localStorage.theme = 'light'
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  const go = async (path) => {
    await p.goto((process.env.BASE_URL || 'http://127.0.0.1:4175') + path)
    await p.waitForTimeout(1350)
  }
  const shot = async (name) => {
    await p.screenshot({ path: folder + '/' + name + '.png' })
  }
  await go('/app/group')
  await expect(p.getByText('Sign in to create a hike')).toBeVisible()
  await shot('group')
  await go('/app/profile#error=access_denied&error_code=otp_expired')
  await expect(p.getByRole('alert')).toContainText('expired')
  await shot('expired')
  await p.route('**/auth/v1/otp**', (r) => r.fulfill({ json: {} }))
  await p.getByPlaceholder('Email', { exact: true }).fill('hiker@example.invalid')
  await p.getByText('Send code', { exact: true }).click()
  await expect(p.getByText(/Resend code/)).toBeDisabled()
  await shot('code-mocked')
  await go('/app')
  await p.getByRole('button', { name: 'Report', exact: true }).click()
  await expect(p.getByText('Sign in to submit a report')).toBeVisible()
  await shot('guest-report')
  console.log('Guest checks passed')
} finally {
  await b.close()
}
