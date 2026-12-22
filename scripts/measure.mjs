import { actors, cleanup, isolate, storageKey } from './live-users.mjs'
import { createServer, loadEnv } from 'vite'
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
const env = loadEnv('development', process.cwd())
const guest = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const folder = 'docs/evidence/'
mkdirSync(folder, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)))
const clock = () => performance.now()
const iso = (dt = 0) => new Date(Date.now() + dt).toISOString()
const query = async (req) => {
  const { data, error } = await req
  if (error) throw error
  return data
}
const kinds = ['report', 'polling', 'location', 'sos', 'cancel', 'offline']
const file = (k) => folder + k + '.csv'
const record = (k, i, ms, success = true) =>
  appendFileSync(file(k), [i, iso(), ms.toFixed(3), Number(success)].join(',') + '\n')
let peers, channel, server, browser
try {
  peers = await actors()
  const [a, b] = peers
  isolate(peers)
  console.log('Two distinct six-digit OTP sessions, reports isolated')
  const group_id = await query(
    a.db.rpc('start_hike', {
      title: 'AlaTau isolated measurement',
      track: 'furmanov',
      starts: iso(-600000),
      deadline: iso(7200000),
      threshold: 300,
      buffer: 15,
      display_name: 'Client A',
    }),
  )
  const { token } = await query(a.db.from('group_invites').select('token').eq('group_id', group_id).single())
  assert.equal(await query(b.db.rpc('join_hike', { code: token, display_name: 'Client B' })), group_id)
  const events = []
  channel = b.db.channel('thesis-' + randomUUID())
  for (const table of ['hazard_reports', 'live_locations', 'sos_events'])
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, (p) => {
      // Reports carry no author. They are isolated above and matched by id below.
      if (table === 'hazard_reports' || p.new?.user_id === a.id)
        events.push({ table, row: p.new, at: clock() })
    })
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Realtime timeout')), 18000)
    channel.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        clearTimeout(timer)
        resolve()
      }
    })
  })
  const payload = (i) => ({
    id: randomUUID(),
    lon: 76.8 + i * 0.001,
    lat: 43.31,
    gpsLon: 77.06,
    gpsLat: 43.17,
    severity: 1,
    kind: 'signal',
    description: '',
    created_at: iso(),
  })
  const receive = async (kind, i, table, predicate, request, read) => {
    const start = clock()
    await query(request)
    while (clock() - start < 15000) {
      const found = events.find((e) => e.at >= start && e.table === table && predicate(e.row))
      if (found) {
        const row = await query(read())
        assert(row && predicate(row))
        record(kind, i, clock() - start)
        return start
      }
      await sleep(5)
    }
    throw Error(kind + ' Realtime timeout at ' + i)
  }
  const first = payload(0)
  assert.equal(await query(a.db.rpc('report', { payload: first })), first.id)
  const getReport = (c, id) => c.from('hazard_reports').select('*').eq('id', id).maybeSingle()
  assert.equal(await query(getReport(guest, first.id)), null)
  assert.equal((await query(getReport(b.db, first.id))).is_remote, true)
  assert((await a.db.rpc('report', { payload: { ...payload(99), gpsLon: null } })).error)
  assert((await a.db.from('hazard_reports').insert(first)).error)
  assert.equal(
    await query(b.db.rpc('vote', { rid: first.id, yes: true, x: first.lon, y: first.lat })),
    'confirmed',
  )
  assert.equal(
    (await query(a.db.from('user_reputation').select('score').eq('user_id', a.id).single())).score,
    51,
  )
  console.log('Remote classification, RLS isolation, invalid GPS and +1 confirmation checked')
  isolate(peers, true)
  server = await createServer({
    server: { host: '127.0.0.1', port: 5196, strictPort: true, hmr: false },
    logLevel: 'error',
  })
  await server.listen()
  browser = await chromium.launch()
  const p = await browser.newPage({ serviceWorkers: 'block' })
  await p.route('**/bench-only', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html lang="en"></html>' }),
  )
  await p.goto('http://127.0.0.1:5196/bench-only')
  await p.evaluate(
    async ({ key, session }) => {
      localStorage.setItem(key, JSON.stringify(session))
      const state = await import('/src/trail/state.js')
      const { submit, retry } = await import('/src/trail/dispatch.js')
      const { pending } = await import('/src/trail/outbox.js')
      state.set({ userId: session.user.id })
      await state.remote().auth.getSession()
      window.queue = async (data) => {
        if (navigator.onLine) throw Error('online')
        await submit('report', data)
        return (await pending(session.user.id)).length
      }
      window.flush = async () => {
        if (!navigator.onLine) throw Error('offline')
        await retry()
        return (await pending(session.user.id)).length
      }
    },
    { key: storageKey, session: a.session },
  )
  for (const k of kinds) writeFileSync(file(k), 'trial,utc_end,latency_ms,success\n')
  for (let batch = 0; batch < 6; batch++) {
    const polls = []
    const pollingQuery = () =>
      query(b.db.from('hazard_reports').select('id').eq('kind', 'signal').eq('lat', 43.31))
    const epoch = clock()
    await pollingQuery()
    const tick = (async () => {
      await sleep(epoch + 30000 - clock())
      const ids = await pollingQuery()
      return { ids, at: clock() }
    })()
    for (let j = 0; j < 5; j++) {
      const i = 5 * batch + j + 1
      await sleep(epoch + 1500 + j * 5600 + ((batch * 839) % 2200) - clock())
      const data = payload(i)
      const start = await receive(
        'report',
        i,
        'hazard_reports',
        (r) => r.id === data.id,
        a.db.rpc('report', { payload: data }),
        () => getReport(b.db, data.id),
      )
      polls.push({ i, start, id: data.id })
    }
    const { ids, at } = await tick
    for (const row of polls) {
      assert(ids.some((x) => x.id === row.id))
      record('polling', row.i, at - row.start)
    }
    assert((await a.db.rpc('report', { payload: payload(100) })).error?.message.includes('rate limit'))
    isolate(peers, true)
    console.log('Paired 30-second polling and realtime', batch * 5 + 5)
    for (let j = 0; j < 5; j++) {
      const i = 5 * batch + j + 1
      const pos = {
        group_id,
        user_id: a.id,
        lat: 43.15,
        lon: 77 + i / 100000,
        updated_at: iso(),
        accuracy: 8,
      }
      await receive(
        'location',
        i,
        'live_locations',
        (r) => Math.abs(r.lon - pos.lon) < 1e-8,
        a.db.from('live_locations').upsert(pos),
        () => b.db.from('live_locations').select('*').eq('group_id', group_id).eq('user_id', a.id).single(),
      )
      const id = randomUUID()
      const read = () => b.db.from('sos_events').select('*').eq('id', id).single()
      await receive(
        'sos',
        i,
        'sos_events',
        (r) => r.id === id && !r.cancelled_at,
        a.db.from('sos_events').insert({ group_id, id, kind: 'other', lon: pos.lon, lat: pos.lat }),
        read,
      )
      await receive(
        'cancel',
        i,
        'sos_events',
        (r) => r.id === id && !!r.cancelled_at,
        a.db.from('sos_events').update({ cancelled_at: iso() }).eq('id', id),
        read,
      )
      const queued = payload(i + 40)
      await p.context().setOffline(true)
      assert.equal(await p.evaluate((data) => window.queue(data), queued), 1)
      assert.equal(await query(getReport(b.db, queued.id)), null)
      const t = clock()
      await p.context().setOffline(false)
      const left = await p.evaluate(() => window.flush())
      const row = await query(getReport(b.db, queued.id))
      record('offline', i, clock() - t, left === 0 && row?.id === queued.id)
      assert(left === 0 && row?.id === queued.id)
      if (j === 3) isolate(peers, true)
    }
    isolate(peers, true)
    console.log('Position, SOS, cancellation, Chromium offline recovery', 5 * batch + 5)
  }
} catch (e) {
  console.error(
    e.stderr?.toString().slice(-300) || e.message?.slice(0, 220),
    e.stack?.split('\n')[1]?.slice(0, 155),
  )
  process.exitCode = 1
} finally {
  await browser?.close()
  await server?.close()
  if (channel) await peers[1].db.removeChannel(channel)
  await cleanup(peers)
  console.log('Isolated fixtures and policy removed')
}
