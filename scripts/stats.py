from pathlib import Path as P
import json
roots=['src/trail','src/components','src/pages','src/services','src/context','src/data','src/lib','src','supabase/functions','supabase/migrations','tests','e2e','scripts']
seen=set()
groups=[]
for root in roots:
 files=sorted(f for f in P(root).rglob('*') if f.suffix in ('.ts','.js','.jsx','.mjs','.css','.sql','.py') and f not in seen)
 seen.update(files)
 groups.append((root if root!='src' else 'src (remaining files)',len(files),sum(len(p.read_text(encoding='utf8').splitlines()) for p in files)))
deps=json.loads(P('package-lock.json').read_text(encoding='utf8'))['packages']
lines=['# Implementation inventory','','AlaTau 1.3.0. Source counts use physical lines including comments and blank lines, by non-overlapping directory. Counting includes JS, JSX, MJS, TS, CSS, Python and SQL. It excludes generated assets, JSON tracks, lockfiles, packages, Android scaffolding and build output. Run python scripts/stats.py from the root to refresh file counts.','','| Module | Files | Lines |','|---|---:|---:|']
for name,n,l in groups:lines.append(f'| {name} | {n} | {l:,} |')
lines+=['| **Total** | **%d** | **%s** |'%(len(seen),format(sum(x[2] for x in groups),',')),'','## Hosted backend and test inventory','','The catalog was checked on 20 December 2026 UTC with pg_tables, pg_policies, pg_publication_tables and supabase_migrations.schema_migrations. Counts refer to the public schema unless stated otherwise. Temporary measurement policies were removed.','','| Item | Count |','|---|---:|','| Public tables | 47 |','| Public tables with RLS | 47 |','| Public RLS policies | 81 |','| Tables in supabase_realtime | 12 |','| Applied migrations | 17 |',f"| Repository migration files | {len(list(P('supabase/migrations').glob('*.sql')))} |",'| Active Edge Functions (guide, notify, weather) | 3 |','| Unit tests | 21 passed in 14 files |','| Playwright cases × two profiles | 22 executions, 21 passed, 1 WebKit skip |','| Acceptance cases | 30 mapped, 28 passed, 2 not run |','| Repeats per measured operational endpoint | 30 |','| Final Lighthouse sessions | 5 |',f"| English thesis screenshots | {len(list(P('docs/screenshots/thesis').glob('*.png')))} |",'','## Resolved dependency versions','','| Dependency | Version |','|---|---|']
for key in ['react','react-dom','react-router-dom','vite','vite-plugin-pwa','tailwindcss','i18next','motion','@supabase/supabase-js','idb','maplibre-gl','react-map-gl','three','@react-three/fiber','@capacitor/core','@capacitor/android','vitest','@playwright/test','lighthouse','eslint']:
 lines.append('| '+key+' | '+deps['node_modules/'+key]['version']+' |')
P('docs/STATS.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
