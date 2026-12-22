import { randomBytes, createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = loadEnv('development', process.cwd())
const ref = readFileSync('supabase/.temp/project-ref', 'utf8').trim()
assert.equal(url, 'https://' + ref + '.supabase.co', 'Use the linked project only')
assert.match(ref, /^[a-z]{20}$/)
assert.match(key, /^sb_publishable_/)
const suffix = randomBytes(10).toString('hex')
const name = 'proof-' + suffix
const users = ['a', 'b'].map((id) => name + '-' + id + '@example.invalid')
const root = mkdtempSync(join(tmpdir(), 'alatau-proof-'))
function cli(args, cwd = process.cwd()) {
  const flags = [...args, '--remote=' + ref, '--yes', '--output-format', 'text']
  const bin = process.env.SUPABASE_BIN
  const cmd = bin
    ? flags
    : [process.env.npm_execpath, 'exec', '--yes', '--package=supabase@3.7.0', '--', 'supabase', ...flags]
  return execFileSync(bin || process.execPath, cmd, {
    cwd,
    encoding: 'utf8',
    timeout: 120000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}
export async function actors() {
  const nonce = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(nonce).digest('hex')
  const dir = join(root, 'supabase', 'functions', name)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(root, 'supabase', 'config.toml'), 'project_id = "proof"\n')
  // Short-lived, scoped provisioning. No production admin key ever passes through the test runner.
  writeFileSync(
    join(dir, 'index.ts'),
    `import {createClient} from 'npm:@supabase/supabase-js@2.97.0'
 import {createHash} from 'node:crypto'
 Deno.serve(async req=>{
  if(req.method!=='POST'||Date.now()>${Date.now() + 300000}||createHash('sha256').update(req.headers.get('x-proof')||'').digest('hex')!=='${digest}')return new Response('',{status:403})
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const mods=await db.from('moderators').select('user_id').limit(1)
  if(mods.error||mods.data?.length) return new Response('An isolated project without real moderators is required',{status:409})
  const result=[]
  for (const email of ${JSON.stringify(users)}) {
   const {data,error}=await db.auth.admin.generateLink({type:'signup',email,password:crypto.randomUUID()+'A1a!'})
   if(error)return new Response(error.message,{status:400})
   result.push(data.properties.email_otp)
  }
  return Response.json(result)
 })`,
  )
  let deployed = false
  try {
    cli(['functions', 'deploy', name, '--use-api', '--no-verify-jwt'], root)
    deployed = true
    let r
    for (let i = 0; i < 10; i++) {
      r = await fetch(url + '/functions/v1/' + name, {
        method: 'POST',
        headers: { apikey: key, 'x-proof': nonce },
      })
      if (r.status !== 404) break
      await new Promise((resolve) => setTimeout(resolve, 1100))
    }
    if (!r.ok) throw Error('Provisioning ' + r.status + ' ' + (await r.text()).slice(0, 180))
    const hashes = await r.json()
    return await Promise.all(
      hashes.map(async (token, i) => {
        assert.match(token, /^[0-9]{6}$/)
        const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
        const { data, error } = await db.auth.verifyOtp({ email: users[i], token, type: 'email' })
        if (error) throw error
        return { db, session: data.session, id: data.user.id }
      }),
    )
  } finally {
    if (deployed) cli(['functions', 'delete', name])
  }
}
const policy = 'bench_' + suffix
export function isolate([a, b], reset = false) {
  assert([a, b].every((p) => /^[0-9a-f-]{36}$/.test(p.id)))
  const sql = join(root, 'isolate.sql')
  const guard = "user_id in (select id from auth.users where email in ('" + users.join("','") + "'))"
  writeFileSync(
    sql,
    reset
      ? 'begin;delete from public.hazard_reports where id in (select report_id from public.report_authors where ' +
          guard +
          ');delete from public.sos_events where cancelled_at is not null and ' +
          guard +
          ';commit;'
      : `create function trail_private.${policy}(rid uuid) returns boolean language sql stable security definer set search_path='' as
          $$select exists(select 1 from public.report_authors where report_id=rid and user_id='${a.id}')$$;
          grant execute on function trail_private.${policy}(uuid) to anon,authenticated;` +
          'create policy ' +
          policy +
          ' on public.hazard_reports as restrictive for select using(not trail_private.' +
          policy +
          "(id) or (select auth.uid()) in ('" +
          a.id +
          "'::uuid,'" +
          b.id +
          "'::uuid));",
  )
  cli(['db', 'query', '--file', sql])
}
export async function cleanup(actors) {
  await Promise.allSettled((actors || []).map((a) => a.db.auth.signOut()))
  const sql = join(root, 'cleanup.sql')
  writeFileSync(
    sql,
    `begin;
 create temp table proof_ids on commit drop as select id from auth.users where email in ('${users.join("','")}');
 delete from public.deliveries where recipient in (select id from proof_ids);
 delete from public.sos_events where user_id in (select id from proof_ids);
 delete from public.hazard_votes where user_id in (select id from proof_ids);
 delete from public.hazard_reports where id in (select report_id from public.report_authors where user_id in (select id from proof_ids));
 delete from public.checkins where user_id in (select id from proof_ids);
 delete from public.group_messages where user_id in (select id from proof_ids);
 delete from public.groups where leader in (select id from proof_ids);
 delete from public.users where id in (select id from proof_ids);
 delete from auth.users where id in (select id from proof_ids);
 drop policy if exists ${policy} on public.hazard_reports;
 drop function if exists trail_private.${policy}(uuid);
 commit;`,
  )
  try {
    cli(['db', 'query', '--file', sql])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
export const storageKey = 'sb-' + ref + '-auth-token'
