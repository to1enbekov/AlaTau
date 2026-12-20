import { actors, cleanup, storageKey } from './live-users.mjs'
import { loadEnv } from 'vite'
import { createClient } from '@supabase/supabase-js'
import { chromium, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const env = loadEnv('development', process.cwd())
const guest = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const query = async (q) => {
  const { data, error } = await q
  if (error) throw error
  return data
}
const iso = (n) => new Date(Date.now() + n).toISOString()
let peers, browser
try {
  peers = await actors()
  const [a, b] = peers
  const group_id = await query(
    a.db.rpc('start_hike', {
      title: 'AlaTau private GPS check',
      track: 'furmanov',
      starts: iso(-30000),
      deadline: iso(7200000),
      threshold: 300,
      buffer: 15,
      display_name: 'Client A',
    }),
  )
  await query(a.db.from('live_locations').insert({ group_id, lat: 43.17, lon: 77.07, accuracy: 9 }))
  const positions = (c) => c.from('live_locations').select('user_id').eq('group_id', group_id)
  assert.equal((await query(positions(a.db))).length, 1)
  assert.equal((await query(positions(b.db))).length, 0)
  const anon = await positions(guest)
  assert(anon.error?.code === '42501' || anon.data?.length === 0)
  const direct = await guest
    .from('hazard_reports')
    .insert({ kind: 'signal', lat: 43.17, lon: 77.07, severity: 1, expires_at: iso(600000) })
  assert.equal(direct.error?.code, '42501')
  const origin = 'http://127.0.0.1:4175'
  browser = await chromium.launch()
  const p = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    storageState: {
      cookies: [],
      origins: [
        {
          origin,
          localStorage: [
            { name: storageKey, value: JSON.stringify(a.session) },
            { name: 'lang', value: 'en' },
          ],
        },
      ],
    },
  })
  await p.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition() {
          window.stalled = performance.now()
          const obs = new MutationObserver(() => {
            if (document.querySelector('dialog [role="alert"]')) {
              window.promptMs = performance.now() - window.stalled
              obs.disconnect()
            }
          })
          obs.observe(document.body, { childList: true, subtree: true })
        },
      },
    })
  })
  await p.goto(origin + '/app')
  await p.locator('[data-realtime=true]').waitFor()
  await p.getByRole('button', { name: 'Report', exact: true }).click()
  await p.locator('dialog [role="alert"]').waitFor({ timeout: 10000 })
  const ms = Math.round(await p.evaluate(() => window.promptMs))
  assert(ms >= 7400 && ms <= 8000)
  await expect(p.locator('dialog .stickySend button')).toBeDisabled()
  await p.screenshot({ path: 'docs/screenshots/thesis/gps-timeout.png' })
  writeFileSync(
    'docs/evidence/functional-checks.json',
    JSON.stringify(
      {
        utc: iso(0),
        ownerPositionRows: 1,
        nonMemberRows: 0,
        anonymousRead: anon.error?.code || 'empty',
        anonymousInsert: direct.error.code,
        stalledGpsPromptMs: ms,
        submitDisabled: true,
      },
      null,
      2,
    ),
  )
  console.log('RLS and GPS checks passed at', ms, 'ms')
} catch (e) {
  console.error(e.message.slice(0, 140), e.stack?.split('\n')[1])
  process.exitCode = 1
} finally {
  await browser?.close()
  await cleanup(peers)
}
