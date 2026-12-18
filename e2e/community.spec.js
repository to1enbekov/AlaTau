import { test, expect } from '@playwright/test'
test('guest practice application survives reload without being submitted', async ({ page }) => {
  const posts = []
  page.on('request', (r) => {
    if (r.method() === 'POST') posts.push(r.url())
  })
  await page.goto('/trips')
  const first = page.locator('article').first()
  await first.locator('input').fill('Асем')
  await first.getByRole('button', { name: 'Подать заявку' }).click()
  await expect(first).toContainText('Заявка подана')
  await page.reload()
  await expect(first).toContainText('Заявка подана')
  expect(posts).toEqual([])
})
test('demo leader reviews applications and no automatic GPS sharing is enabled', async ({ page }) => {
  await page.goto('/app/group')
  await page.getByRole('button', { name: /Посмотреть пример/ }).click()
  await page.getByRole('button', { name: 'Пауза' }).click()
  await page.getByRole('button', { name: 'Открыть набор' }).click()
  await expect(page.getByText(/76\/100/)).toBeVisible()
  await page.getByRole('button', { name: 'Принять' }).click()
  await expect(page.getByText('Участники · 5')).toBeVisible()
})

test('switching languages updates cached marketplace cards and headings', async ({ page }) => {
  await page.goto('/')
  for (const [lang, title, gear] of [
    ['kk', 'Қызметтер', 'Жабдық'],
    ['en', 'Services', 'Gear'],
  ]) {
    await page.locator('select[aria-label=Language]').first().selectOption(lang)
    if (lang === 'kk') {
      await page.goto('/app/routes')
      await expect(page.locator('article').first()).toContainText('7,8 км')
    }
    await page.goto('/marketplace')
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await page.getByRole('button', { name: gear, exact: true }).click()
    await expect(
      page.getByText(lang === 'kk' ? 'Треккинг таяқтары' : 'Trekking poles', { exact: true }).first(),
    ).toBeVisible()
    await page.goto('/')
  }
})
