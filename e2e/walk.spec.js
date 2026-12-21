import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const raw = JSON.parse(readFileSync(new URL('../src/trail/tracks.json', import.meta.url), 'utf8'))

test('starts walking, tracks GPS on the offline map and stops on request', async ({ page, context }) => {
  const { coordinates } = raw.features.find((f) => f.properties.id === 'furmanov').geometry
  const [longitude, latitude] = coordinates[4]
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ longitude, latitude, accuracy: 8 })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  await page.goto('/app/routes')
  await page.getByRole('link', { name: 'Пройти маршрут', exact: true }).click()
  await expect(page).toHaveURL(/\/app\?walk=furmanov$/)
  const walk = page.getByRole('region', { name: 'Пеший маршрут', exact: true })
  const marker = page.getByRole('img', { name: 'Моё положение', exact: true })
  await expect(marker).toBeVisible()
  await expect(walk).toContainText('До финиша')
  await context.setOffline(true)
  const before = await marker.getAttribute('style')
  const [nextLon, nextLat] = coordinates[Math.floor(coordinates.length / 2)]
  await context.setGeolocation({ longitude: nextLon, latitude: nextLat, accuracy: 8 })
  await expect(marker).not.toHaveAttribute('style', before)
  await context.setGeolocation({ longitude: nextLon + 0.005, latitude: nextLat, accuracy: 8 })
  await expect(walk).toContainText('До трека')
  await walk.getByRole('button', { name: 'Завершить навигацию' }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(walk).toHaveCount(0)
  await expect(marker).toHaveCount(0)
})
