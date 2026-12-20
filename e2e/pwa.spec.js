import { test, expect } from '@playwright/test'
test('standalone launch, Apple artwork, install steps and offline cold start', async ({
  page,
  context,
  request,
}) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ start_url: '/app', id: '/app', display: 'standalone', scope: '/' })
  await page.goto('/')
  await page.locator('#install').getByRole('button', { name: 'iOS' }).click()
  await expect(page.locator('.iosSteps li')).toHaveCount(3)
  await expect(page.locator('.iosSteps')).toContainText('На экран Домой')
  await expect(page.locator('#install a')).toHaveCount(0)
  const icons = await page.evaluate(async () => {
    const all = [
      ...document.querySelectorAll('link[rel="apple-touch-startup-image"],link[rel="apple-touch-icon"]'),
    ]
    return Promise.all(
      all.map(async (link) => {
        const img = new Image()
        img.src = link.href
        await img.decode()
        return [link.media.match(/\d+/g)?.map(Number) || [180, 180, 1], img.naturalWidth, img.naturalHeight]
      }),
    )
  })
  expect(icons.length).toBeGreaterThan(10)
  for (const [[w, h, d], a, b] of icons) expect([a, b]).toEqual([w * d, h * d])
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  const fresh = await context.newPage()
  await fresh.goto(manifest.start_url)
  await expect(fresh.locator('.tabs')).toBeVisible()
  await fresh.locator('.tabs').getByText('SOS', { exact: true }).click()
  await expect(fresh.locator('a[href="tel:112"]')).toBeVisible()
  await expect(fresh.locator('.sosPage details')).toHaveCount(6)
})

test('service worker accepts a local test push and routes SOS', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright exposes service workers in Chromium')
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  const [worker] = context.serviceWorkers()
  const result = await worker.evaluate(async () => {
    let shown, completed
    const registration = globalThis.registration
    // Capture the OS boundary without displaying an alert to the developer.
    registration.showNotification = async (title, opts) => {
      shown = { title, ...opts }
    }
    try {
      const event = new globalThis.PushEvent('push', { data: JSON.stringify({ body: 'SOS · учебная проверка' }) })
      // Synthetic events do not have a browser-owned lifetime. Await the handler explicitly.
      Object.defineProperty(event, 'waitUntil', {
        value: (promise) => {
          completed = promise
        },
      })
      globalThis.dispatchEvent(event)
      await completed
      return shown
    } finally {
      delete registration.showNotification
    }
  })
  expect(result).toMatchObject({
    title: 'AlaTau',
    data: { path: '/app/sos' },
    body: 'SOS · учебная проверка',
  })
})
