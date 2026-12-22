// Снимает все экраны параллельно и ищет типовые дефекты: горизонтальный сдвиг, мелкие кнопки,
// нарушения WCAG AA (axe-core), ошибки консоли. Перед запуском нужен `npm run build`.
// node scripts/audit-shots.mjs <папка> [light|dark] [ru|kk|en] [guest|demo] [страницы через запятую]
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdirSync, readFileSync } from 'node:fs'
const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const [out = 'output/audit', scheme = 'light', lang = 'ru', mode = 'guest', only = ''] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch()
const all = {
  landing: '/',
  map: '/app',
  group: '/app/group',
  sos: '/app/sos',
  routes: '/app/routes',
  conditions: '/app/routes?view=conditions',
  services: '/app/routes?view=services',
  profile: '/app/profile',
  admin: '/admin',
  catalog: '/catalog',
  marketplace: '/marketplace',
  trips: '/trips',
  challenges: '/challenges',
  settings: '/settings',
  notifications: '/notifications',
  bookings: '/booking-history',
  seller: '/seller',
  watch: '/watch',
  builder: '/trip-builder/furmanov',
}
const inDemo = ['map', 'group', 'sos', 'routes', 'conditions', 'profile', 'admin']
const wanted = only ? only.split(',') : mode === 'demo' ? inDemo : Object.keys(all)
const wide = ['landing', 'map', 'routes', 'admin']
const jobs = wanted.flatMap((name) => [
  [name, 'm', 390, 844],
  ...(wide.includes(name) && mode === 'guest' ? [[name, 'd', 1440, 900]] : []),
])
const report = []
function inspect() {
  const small = [...document.querySelectorAll('button,a,select,summary')]
    .filter((e) => {
      const r = e.getBoundingClientRect()
      return r.width && !e.closest('p,small,.maplibregl-ctrl-attrib') && (r.height < 43 || r.width < 30)
    })
    .map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 25))
  return { overflow: document.documentElement.scrollWidth - innerWidth, small: small.slice(0, 8) }
}
async function shoot([name, tag, width, height]) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: scheme,
    locale: 'ru-RU',
    timezoneId: 'Asia/Almaty',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  await context.addInitScript(
    ([l, demo]) => {
      localStorage.setItem('lang', l)
      if (demo) sessionStorage.setItem('demo', '1')
    },
    [lang, mode === 'demo'],
  )
  const page = await context.newPage(),
    errors = new Set()
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text().slice(0, 160)))
  page.on('pageerror', (e) => errors.add('PAGE ' + e.message.slice(0, 160)))
  await page.goto(base + all[name], { waitUntil: 'load' })
  await page.waitForTimeout(3000)
  await page.screenshot({ path: `${out}/${name}-${tag}.png` })
  const info = await page.evaluate(inspect)
  await page.evaluate(axeSource)
  const axe = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })
    return violations.map(
      (v) => v.id + ' ×' + v.nodes.length + ' ' + v.nodes[0].target.join(' ').slice(0, 90),
    )
  })
  if (tag === 'm' ? name !== 'map' : name === 'landing') {
    const scroller = name === 'landing' ? 'main' : '.legacy, .viewport, .page'
    const tall = await page.evaluate((q) => {
      const nodes = [...document.querySelectorAll(q)]
      return Math.max(...nodes.map((n) => n.scrollHeight))
    }, scroller)
    await page.setViewportSize({ width, height: Math.min(tall + (name === 'landing' ? 0 : 190), 12000) })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${out}/${name}-${tag}-full.png` })
  }
  report.push({ page: name + '-' + tag, ...info, axe, errors: [...errors] })
  await context.close()
}
async function worker() {
  while (jobs.length) {
    const job = jobs.shift()
    await shoot(job).catch((e) => report.push({ page: job[0], failed: e.message.slice(0, 200) }))
  }
}
await Promise.all([1, 2, 3, 4].map(worker))
for (const r of report) {
  const clean = !r.failed && r.overflow <= 0 && !r.small.length && !r.axe.length && !r.errors.length
  console.log(clean ? r.page + ' ok' : JSON.stringify(r))
}
await browser.close()
await server.close()
process.exit(0)
