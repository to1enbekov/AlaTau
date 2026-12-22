import { test, expect } from '@playwright/test'
test.use({ serviceWorkers: 'block' })
test('weather works without Supabase and the dated cache survives an outage', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', async (r) => {
    const p = new URL(r.request().url()).searchParams
    expect(p.get('timezone')).toBe('Asia/Almaty')
    const date = Date.parse(p.get('start_date') + 'T00:00:00+05:00') / 1000
    const time = Array.from({ length: 216 }, (_, i) => date + i * 3600)
    const rows = [0, 1, 2].map((i) => ({
      hourly: {
        time,
        ...Object.fromEntries(
          p
            .get('hourly')
            .split(',')
            .map((k) => [k, time.map(() => (k === 'temperature_2m' ? 17 - i : 1))]),
        ),
      },
      daily: {
        sunrise: Array.from({ length: 9 }, (_, i) => date + i * 86400 + 18000),
        sunset: Array.from({ length: 9 }, (_, i) => date + i * 86400 + 68000),
      },
    }))
    await r.fulfill({ json: rows })
  })
  await page.goto('/app/routes?view=conditions')
  await expect(page.getByText(/17 °C/).first()).toBeVisible()
  await expect(page.locator('.weekGrid b')).toHaveCount(7)
  await expect(page.locator('.weekGrid .recommended')).toHaveCount(1)
  await expect(page.locator('.riskBand')).toContainText(/\d+\/100/)
  await page.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const q = indexedDB.open('trail-weather')
      q.onsuccess = () => resolve(q.result)
    })
    const tx = db.transaction('rows', 'readwrite')
    const req = tx.objectStore('rows').openCursor()
    req.onsuccess = () => {
      const c = req.result
      if (c) {
        c.update({ ...c.value, saved: Date.now() - 3600000 })
        c.continue()
      }
    }
    await new Promise((resolve) => (tx.oncomplete = resolve))
  })
  await page.route('https://api.open-meteo.com/**', (r) => r.abort())
  await page.reload()
  await expect(page.getByText(/Сохранённый прогноз от/)).toBeVisible()
  await expect(page.locator('.riskBand.riskRed')).toBeVisible()
})
test('no suggested day when the service has reached its quota', async ({ page }) => {
  let calls = 0
  await page.route('https://api.open-meteo.com/**', (r) => {
    calls++
    return r.fulfill({ status: 429, json: { reason: 'Daily API request limit exceeded' } })
  })
  await page.goto('/app/routes?view=conditions')
  await expect(page.locator('.riskBand')).toBeVisible()
  await expect.poll(() => calls).toBeGreaterThan(0)
  await expect(page.locator('.week')).toHaveCount(0)
  await expect(page.locator('[data-track-report]')).toHaveCount(2)
  await expect(page.getByText(/Сообщений на треке · 2/).first()).toBeVisible()
})
test('review and hidden reports stay out of the active queue', async ({ page }) => {
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Демо' }).click()
  await expect(page.locator('.danger').filter({ hasText: 'SOS' }).first()).toBeVisible()
  const choose = (name) => page.getByRole('button', { name, exact: true }).click()
  const review = page
    .locator('article[id]')
    .filter({ has: page.getByRole('button', { name: 'Скрыть' }) })
    .first()
  await expect(review).toBeVisible()
  const id = await review.getAttribute('id')
  const report = page.locator(`article[id="${id}"]`)
  await choose('Активные')
  await expect(page.getByRole('heading', { name: /^Активные/ })).toBeVisible()
  await expect(report).toHaveCount(0)
  await choose('На проверке')
  await report.getByRole('button', { name: 'Скрыть' }).click()
  await expect(report).toHaveCount(0)
  await choose('Закрытые')
  await expect(report).toBeVisible()
  await choose('Активные')
  await expect(report).toHaveCount(0)
})
