import { actors, cleanup } from './live-users.mjs'
import { createServer, loadEnv } from 'vite'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const iso = (offset = 0) => new Date(Date.now() + offset).toISOString()
const query = async (q) => {
  const { data, error } = await q
  if (error) throw error
  return data
}
let peers, server, channel
try {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  const { risk, weightedScore, weights } = await server.ssrLoadModule('/src/trail/risk.js')
  const { warnings } = await server.ssrLoadModule('/src/trail/separation.js')
  const { byId, onTrack } = await server.ssrLoadModule('/src/trail/tracks.js')
  const { forInterval } = await server.ssrLoadModule('/src/trail/weather.js')
  const env = loadEnv('development', process.cwd())
  const track = byId('furmanov')
  const response = await fetch(env.VITE_SUPABASE_URL + '/functions/v1/weather?track=furmanov', {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY },
  })
  assert(response.ok)
  const raw = await response.json()
  const start = Date.now(),
    end = start + track.hours * 36e5
  const forecasts = forInterval(raw, track, start, end)
  peers = await actors()
  const [a, b] = peers
  const group_id = await query(
    a.db.rpc('start_hike', {
      title: 'AlaTau separation trials',
      track: track.id,
      starts: iso(-30000),
      deadline: iso(7200000),
      threshold: 300,
      buffer: 15,
      display_name: 'Client A',
    }),
  )
  const { token } = await query(a.db.from('group_invites').select('token').eq('group_id', group_id).single())
  assert.equal(await query(b.db.rpc('join_hike', { code: token, display_name: 'Client B' })), group_id)
  const groups = await query(b.db.from('groups').select('*').eq('id', group_id))
  const members = await query(b.db.from('group_members').select('*').eq('group_id', group_id))
  const example = await query(b.db.from('training_reports').select('*').eq('track', track.id).single())
  const reports = [
    {
      ...onTrack(track, example.fraction),
      kind: example.kind,
      severity: 2,
      trust: 50,
      created_at: iso(-600000),
      expires_at: iso(86400000),
      status: 'new',
    },
  ]
  const params = { track, forecasts, members, reports, start, end }
  const ref = risk(params)
  const rows = ['trial,latency_ms,score,identical'],
    effects = ['trial,factor,baseline,minus10,plus10,delta_minus,delta_plus']
  for (let i = 1; i <= 30; i++) {
    const t = performance.now(),
      r = risk(params),
      dt = performance.now() - t
    rows.push([i, dt.toFixed(6), r.score, Number(JSON.stringify(r) === JSON.stringify(ref))].join(','))
    const base = Object.fromEntries(Object.keys(weights).map((k) => [k, 50]))
    for (const k of Object.keys(weights)) {
      const lo = weightedScore({ ...base, [k]: 40 }),
        hi = weightedScore({ ...base, [k]: 60 }),
        score = weightedScore(base)
      effects.push(
        [i, k, score, lo.toFixed(2), hi.toFixed(2), (lo - score).toFixed(2), (hi - score).toFixed(2)].join(
          ',',
        ),
      )
    }
  }
  const save = (k, v) => writeFileSync('docs/evidence/' + k + '.csv', v.join('\n') + '\n')
  save('risk', rows)
  save('sensitivity', effects)
  writeFileSync(
    'docs/evidence/risk-input.json',
    JSON.stringify(
      {
        start,
        end,
        track: track.id,
        forecasts,
        weather_saved: raw.saved,
        source: raw.source,
        members: members.map(({ experience, gear }) => ({ experience, gear })),
        reports,
      },
      null,
      2,
    ),
  )
  const seen = []
  channel = b.db
    .channel('separation-' + group_id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'live_locations' }, (p) => {
      if (p.new?.group_id === group_id) seen.push(p.new)
    })
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Realtime timeout')), 15000)
    channel.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        clearTimeout(timer)
        resolve()
      }
    })
  })
  const measures = ['trial,latency_ms,alert,false_positive,separation_m']
  const pos = (user_id, fraction) => {
    const { lon, lat } = onTrack(track, fraction)
    return { user_id, group_id, lon, lat, updated_at: iso() }
  }
  for (let i = 1; i <= 30; i++) {
    const f = 0.1 + i * 0.003
    await query(b.db.from('live_locations').upsert(pos(b.id, f)))
    const check = async (fraction) => {
      const point = pos(a.id, fraction),
        n = seen.length,
        t = performance.now()
      await query(a.db.from('live_locations').upsert(point))
      while (!seen.slice(n).some((p) => p.user_id === a.id && Math.abs(p.lon - point.lon) < 1e-8)) {
        if (performance.now() - t > 15000) throw Error('Location timeout')
        await sleep(5)
      }
      const positions = await query(b.db.from('live_locations').select('*').eq('group_id', group_id))
      assert.equal(positions.length, 2)
      const alerts = warnings({ groups, positions, members })
      return {
        dt: performance.now() - t,
        warning: alerts.find((p) => p.user_id === b.id && p.why === 'split'),
        any: alerts.length > 0,
      }
    }
    const near = await check(f + 0.001)
    const far = await check(f + 0.2)
    measures.push(
      [i, far.dt.toFixed(3), Number(!!far.warning), Number(near.any), far.warning?.meters || 0].join(','),
    )
    save('separation', measures)
    if (i % 5 === 0) console.log('Paired separation trials', i)
  }
} catch (e) {
  console.error(e.message?.slice(0, 180), e.stack?.split('\n')[1])
  process.exitCode = 1
} finally {
  if (channel) await peers[1].db.removeChannel(channel)
  await server?.close()
  await cleanup(peers)
}
