// Прогоняет supabase/tests/*.sql в локальной базе. Каждый файл сам откатывает свои данные.
// Нужна база без отчётов и групп: миграции и seed.sql.
// Имя контейнера можно передать аргументом: node scripts/db-test.mjs supabase_db_other
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
const container = process.argv[2] || 'supabase_db_alatau-diploma'
let failed = 0
for (const file of readdirSync('supabase/tests').filter((f) => f.endsWith('.sql'))) {
  const run = spawnSync(
    'docker',
    ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q'],
    { input: readFileSync('supabase/tests/' + file), encoding: 'utf8' },
  )
  if (run.status === 0) console.log('ok     ' + file)
  else {
    failed++
    console.error('FAILED ' + file + '\n' + (run.stderr || run.error?.message))
  }
}
process.exit(failed ? 1 : 0)
