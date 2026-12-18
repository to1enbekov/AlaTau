import { chromium, devices } from '@playwright/test'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const folder = 'docs/screenshots/v2/P4/'
await mkdir(folder, { recursive: true })
try {
  const page = await b.newPage({
    ...devices['Pixel 8'],
    deviceScaleFactor: 1,
    locale: 'ru-RU',
    permissions: ['geolocation'],
    geolocation: { latitude: 43.16, longitude: 77.062, accuracy: 5 },
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  page.on('pageerror', (e) => console.log('Error', e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /webglcontextlost|context lost|cannot read|invalid|undefined/i.test(m.text()))
      console.log(m.text().slice(0, 130))
  })
  await page.goto((process.env.SCREEN_URL || 'http://127.0.0.1:5173') + '/app/routes', {
    waitUntil: 'domcontentloaded',
  })
  await page.getByText('Тихий трекер и компас', { exact: true }).click()
  await button('Начать запись').click()
  for (let i = 0; i < 8; i++) {
    await page
      .context()
      .setGeolocation({ latitude: 43.16 + 0.00024 * i, longitude: 77.062 + 0.0003 * i, accuracy: 5 })
    await page.waitForTimeout(400)
  }
  await page.waitForTimeout(300)
  await button('Остановить').click({ timeout: 3000 })
  await page.locator('.storyImage').waitFor({ timeout: 5000 })
  await page.locator('section:has(> .storyImage) input[type=file]').setInputFiles('public/topo0.webp')
  await page.waitForTimeout(600)
  const download = async (name, path) => {
    const f = page.waitForEvent('download')
    await button(name).click()
    await (await f).saveAs(path)
  }
  await download('Сохранить карточку', '../story.jpg')
  await page.locator('.storyImage').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await sharp(await page.screenshot())
    .webp()
    .toFile(folder + 'record.webp')
  await button('3D-пролёт').click()
  await button('Начать пролёт')
    .waitFor({ timeout: 35000 })
    .catch(async (e) => {
      console.log(
        await page
          .locator('article')
          .first()
          .innerText()
          .then((s) => s.slice(0, 350)),
      )
      throw e
    })
  await page.locator('.flyCanvas').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(2500)
  await button('Начать пролёт').click()
  await page.waitForTimeout(6300)
  await sharp(await page.screenshot())
    .webp()
    .toFile(folder + 'flyover.webp')
  await button('Сохранить видео').waitFor({ timeout: 25000 })
  await download('Сохранить видео', '../flight.webm')
} finally {
  await b.close()
}
