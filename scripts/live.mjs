import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { readFileSync, mkdirSync } from 'node:fs'
import { actors, cleanup, storageKey, isolate } from './live-users.mjs'
import { film } from './live-video.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const origin = 'http://127.0.0.1:4194'
const coords = JSON.parse(readFileSync('src/trail/tracks.json', 'utf8')).features.find(
  (f) => f.properties.id === 'furmanov',
).geometry.coordinates
const folder = process.env.LIVE_PROBE ? 'output/live/verification' : 'docs/screenshots/v3/A'
mkdirSync(folder, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const button = (p, name) => p.getByRole('button', { name, exact: true })
const tab = (p, name) => p.locator('.tabs').getByText(name, { exact: true }).click()
async function data(req) {
  const { data, error } = await req
  if (error) throw error
  return data
}
async function shot(p, name) {
  await sharp(await p.screenshot())
    .webp({ quality: 90 })
    .toFile(folder + '/' + name + '.webp')
}
const pages = [],
  errors = []
async function open(browser, actor, i) {
  const [longitude, latitude] = coords[i * 12]
  const size = { width: 412, height: 890 }
  const ctx = await browser.newContext({
    viewport: size,
    locale: 'ru-RU',
    timezoneId: 'Asia/Almaty',
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    geolocation: { longitude, latitude, accuracy: 8 },
    permissions: ['geolocation'],
    recordVideo: { dir: 'output/live', size },
    storageState: {
      cookies: [],
      origins: [{ origin, localStorage: [{ name: storageKey, value: JSON.stringify(actor.session) }] }],
    },
  })
  const p = await ctx.newPage()
  pages[i] = p
  p.setDefaultTimeout(18000)
  p.events = []
  p.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      try {
        const e = JSON.parse(String(payload))
        const table = e.payload?.data?.table || e[4]?.data?.table
        if (table) p.events.push(table)
      } catch {
        /* binary heartbeat */
      }
    }),
  )
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 100)))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/rest/v1/'))
      console.log(i, r.status(), new URL(r.url()).pathname)
  })
  await p.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  await p.goto(origin + '/app', { waitUntil: 'domcontentloaded' })
  await p.locator('[data-realtime=true]').waitFor()
  return p
}
const both = (fn) => Promise.all(pages.map(fn))
const frame = (p, table) => expect.poll(() => p.events.includes(table), { timeout: 12000 }).toBe(true)
let people, server, browser, video
async function run() {
  server = await preview({ preview: { host: '127.0.0.1', port: 4194, strictPort: true }, logLevel: 'error' })
  console.log('Preparing isolated accounts')
  people = await actors()
  isolate(people)
  const [a, b] = people
  assert.notEqual(a.id, b.id)
  const id = await data(
    a.db.rpc('start_hike', {
      title: 'Учебный выход',
      track: 'furmanov',
      starts: new Date(Date.now() - 600000).toISOString(),
      deadline: new Date(Date.now() + 3600000).toISOString(),
      threshold: 300,
      buffer: 15,
      display_name: 'Аян',
    }),
  )
  const { token } = await data(a.db.from('group_invites').select('token').eq('group_id', id).single())
  assert.equal(await data(b.db.rpc('join_hike', { code: token, display_name: 'Дана' })), id)
  console.log('Two distinct users, one private hike')
  browser = await chromium.launch()
  const [A, B] = await Promise.all(people.map((a, i) => open(browser, a, i)))
  const list = (p) => p.getByRole('button', { name: /^Рядом ·/ }).click()
  const report = (p) => p.locator('button[data-report]').filter({ hasText: 'Родник' }).first()
  await list(B)
  await button(A, 'Сообщить').click()
  await button(A, 'Родник').click()
  await A.locator('textarea').fill('Учебная проверка связи')
  await sleep(1000)
  await button(A, 'Отправить').click()
  await frame(B, 'hazard_reports')
  await report(B).waitFor()
  await list(A)
  assert.equal(await report(A).getAttribute('data-report'), await report(B).getAttribute('data-report'))
  await shot(B, 'report-received')
  await sleep(1400)
  await both((p) => report(p).click())
  await sleep(1300)
  A.events.length = 0
  await button(B, 'Всё ещё есть').click()
  await frame(A, 'hazard_reports')
  await A.getByRole('dialog')
    .getByText(/Подтверждено/)
    .waitFor()
  await shot(A, 'confirmed')
  console.log('Report and confirmation received via Realtime')
  await sleep(1500)
  await button(A, 'Закрыть').click()
  await both((p) => tab(p, 'Группа'))
  await both((p) => p.getByRole('checkbox', { name: 'Делиться позицией' }).check())
  await both(async (p, i) => {
    await frame(p, 'live_locations')
    await expect(p.locator('.member[data-position=known]')).toHaveCount(2, { timeout: 16000 })
    const rows = await data(people[i].db.from('live_locations').select('user_id,lat,lon').eq('group_id', id))
    const other = rows.find((x) => x.user_id === people[1 - i].id)
    assert(Math.abs(other.lon - coords[(1 - i) * 12][0]) < 0.00001)
    await p
      .locator('.member')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot(p, 'positions-' + i)
  })
  console.log('Both peers see each other')
  await sleep(2500)
  await both((p) => tab(p, 'SOS'))
  const cancel = button(A, 'Ложная тревога')
  await button(A, 'Удерживайте 3 секунды').focus()
  await A.keyboard.down('Space')
  await cancel.waitFor()
  await A.keyboard.up('Space')
  await frame(B, 'sos_events')
  const sos = B.locator('.sosPage article').filter({ hasText: 'Аян' })
  await sos.waitFor()
  await shot(B, 'sos-received')
  await sleep(2200)
  B.events.length = 0
  await cancel.click()
  await frame(B, 'sos_events')
  await expect(sos).toHaveCount(0, { timeout: 12000 })
  console.log('SOS delivered and cancelled')
  await sleep(1100)
  assert.deepEqual(errors, [])
  video = await both((p) => p.video().path())
}
try {
  await run()
} catch (e) {
  console.error(e.stderr?.toString().slice(-450) || e.message?.slice(0, 500))
  for (const p of pages.filter(Boolean)) {
    console.log(
      p.events.slice(-12),
      await p
        .locator('body')
        .innerText()
        .then((t) => t.slice(-340))
        .catch(() => ''),
    )
    await p.screenshot({ path: 'output/live/failure-' + pages.indexOf(p) + '.png' }).catch(() => {})
  }
  process.exitCode = 1
} finally {
  await Promise.allSettled(pages.filter(Boolean).map((p) => p.context().close()))
  await browser?.close()
  await server?.close()
  try {
    await cleanup(people)
  } catch (e) {
    console.error('Cleanup failed', e.stderr?.toString().slice(-400))
    process.exitCode = 1
  }
}
if (video && !process.env.LIVE_PROBE) await film(video)
