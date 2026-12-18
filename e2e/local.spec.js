import { test, expect } from '@playwright/test'
test('local group persists messages, checks and return without sending data', async ({ page }) => {
  const requests = []
  page.on('request', (r) => {
    if (r.method() === 'POST') requests.push(r.url())
  })
  await page.goto('/app/group')
  await page.locator('[name=display_name]').fill('Айша')
  await page.locator('[name=title]').fill('Поход выходного дня')
  await page.getByRole('button', { name: 'Создать группу' }).click()
  await expect(page.getByRole('heading', { name: 'Поход выходного дня' })).toBeVisible()
  await page.getByRole('button', { name: 'Всё ок', exact: true }).click()
  await page.getByRole('button', { name: /½/ }).click()
  await expect(page.getByRole('button', { name: /½ · 1\/1/ })).toBeDisabled()
  await page.reload()
  await expect(page.locator('p').getByText('Всё ок', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /½ · 1\/1/ })).toBeDisabled()
  page.once('dialog', async (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Вернулись' }).click()
  await expect(page.getByRole('heading', { name: 'Новый поход' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Новый поход' })).toBeVisible()
  expect(requests).toEqual([])
})
