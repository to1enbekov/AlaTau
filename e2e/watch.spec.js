import { test, expect } from '@playwright/test'
const token = '0f8fad5b-d9cb-469f-a165-70867728950e'
test('the training hike previews the page for relatives', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('demo', '1'))
  await page.goto('/app/group')
  await page.getByRole('button', { name: 'Ссылка для близких' }).click()
  const card = page.locator('dialog [data-state=active]')
  await expect(card).toContainText('В пути')
  await expect(page.locator('dialog')).toContainText('Нур')
  await expect(page.locator('dialog')).toContainText('Место на карте здесь не показывается')
})
test('a relative gets an explanation when the link is wrong or the server is unreachable', async ({
  page,
}) => {
  await page.goto('/watch')
  await expect(page.getByText('Ссылка не действует')).toBeVisible()
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  await page.goto('/watch#' + token)
  await page.reload()
  await expect(page.getByText('Не получилось узнать статус')).toBeVisible()
  await expect(page.locator('nav')).toHaveCount(0)
})
test('a sheet opens at the bottom on a screen without a map', async ({ page }) => {
  await page.goto('/app/profile')
  await page.locator('.listRow button.btn.spread').click()
  const box = await page.locator('dialog[open]').boundingBox()
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height)
})
