# Implementation inventory

AlaTau 1.3.0. Source counts use physical lines including comments and blank lines, by non-overlapping directory. Counting includes JS, JSX, MJS, TS, CSS, Python and SQL. It excludes generated assets, JSON tracks, lockfiles, packages, Android scaffolding and build output. Run python scripts/stats.py from the root to refresh file counts.

| Module | Files | Lines |
|---|---:|---:|
| src/trail | 61 | 6,829 |
| src/components | 25 | 1,368 |
| src/pages | 15 | 3,921 |
| src/services | 9 | 772 |
| src/context | 4 | 84 |
| src/data | 8 | 310 |
| src/lib | 2 | 41 |
| src (remaining files) | 12 | 2,436 |
| supabase/functions | 4 | 267 |
| supabase/migrations | 17 | 1,672 |
| supabase/tests | 4 | 246 |
| tests | 14 | 351 |
| e2e | 5 | 305 |
| scripts | 28 | 2,468 |
| **Total** | **208** | **21,070** |

## Hosted backend and test inventory

The catalog was checked on 20 December 2026 UTC with pg_tables, pg_policies, pg_publication_tables and supabase_migrations.schema_migrations. Counts refer to the public schema unless stated otherwise. Temporary measurement policies were removed.

| Item | Count |
|---|---:|
| Public tables | 47 |
| Public tables with RLS | 47 |
| Public RLS policies | 81 |
| Tables in supabase_realtime | 12 |
| Applied migrations | 17 |
| Repository migration files | 17 |
| Active Edge Functions (guide, notify, weather) | 3 |
| Unit tests | 21 passed in 14 files |
| Playwright cases × two profiles | 22 executions, 21 passed, 1 WebKit skip |
| Acceptance cases | 32 mapped, 29 passed, 3 not run |
| Repeats per measured operational endpoint | 30 |
| Final Lighthouse sessions | 5 |
| English thesis screenshots | 37 |

## Resolved dependency versions

| Dependency | Version |
|---|---|
| react | 19.2.4 |
| react-dom | 19.2.4 |
| react-router-dom | 7.13.0 |
| vite | 7.3.1 |
| vite-plugin-pwa | 2.0.0 |
| tailwindcss | 3.4.19 |
| i18next | 27.2.13 |
| motion | 15.0.3 |
| @supabase/supabase-js | 2.97.0 |
| idb | 8.0.4 |
| maplibre-gl | 5.24.2 |
| react-map-gl | 8.1.3 |
| three | 0.187.0 |
| @react-three/fiber | 9.8.2 |
| @capacitor/core | 8.7.1 |
| @capacitor/android | 8.7.1 |
| vitest | 4.1.12 |
| @playwright/test | 1.66.0 |
| lighthouse | 12.8.2 |
| eslint | 9.39.3 |
