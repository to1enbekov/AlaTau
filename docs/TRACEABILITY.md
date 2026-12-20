# Requirements traceability

[Requirements](SRS.md) are linked to [test cases](TEST_CASES.md) and [measurements](evidence/SUMMARY.md). “Met” applies only to the stated test environment. The [hosted SQL checks](evidence/sql-checks.json) cover visibility and queue state. Physical push receipts are assessed separately under R-15. See the [status data](evidence/facts.json).

| Requirement | Component | Tests | Observed result | Status |
|---|---|---|---|---|
| R-01 | Auth, EmailLogin | T-01, T-02, T-03 | Two OTP sessions verified. Mocked send shows cooldown. External inbox and physical iOS pending. | partially met |
| R-02 | Auth, PostgreSQL RLS | T-04, T-05 | 47/47 tables have RLS. Guest prompt passed. Owner read one position, non-member saw zero, anonymous request denied. | met |
| R-03 | PostGIS report RPC, Reports | T-06, T-07, T-08 | Origin, missing GPS and risk weighting passed. Browser timeout tested using a stalled device callback. | met |
| R-04 | vote RPC, hazards, risk | T-09, T-10 | Remote +1 and rate rejection passed. TTL tests passed. | met |
| R-05 | Realtime, Data API | T-11, T-12 | 30/30 within 5 s. Realtime p95 1.099 s. Polling median 16.571 s. | met |
| R-06 | Group RPC, live_locations | T-13, T-14 | Two sessions joined. 30/30 within 5 s, p95 0.980 s. | met |
| R-07 | Realtime, separation module | T-15, T-16 | 30/30 detected, p95 0.544 s. Zero false alerts. | met |
| R-08 | SosPage, sos_events | T-17, T-18, T-19 | Browser hold and telephone/SMS checks passed. p95 1.038 s and 0.971 s. | met |
| R-09 | IndexedDB outbox, dispatcher | T-20, T-21 | 30/30 delivered. p95 3.548 s. No premature read. | met |
| R-10 | risk, weather, usePlan | T-22, T-23 | 30/30 identical. p95 0.2702 ms. All five factor tests passed. | met |
| R-11 | weather cache, Routes, Week | T-24 | Outage, quota and risk tests passed. Time labels captured. | met |
| R-12 | i18next, catalog, landing | T-25, T-32 | Automated language and risk checks passed. Nine localized previews captured. Native Kazakh review is pending. | partially met |
| R-13 | Admin, RLS | T-26 | Both browser profiles excluded the review item from Active. After hiding, the guest could read the active control but could not read the hidden item in Supabase. Guest admin access was denied. | met |
| R-14 | Vite, Workbox, browser shell | T-27, T-28 | 89 / 100 / 100 / 100. 1220.03 KiB. Offline cold start passed. | met |
| R-15 | notify, browser push service | T-29, T-30 | Only a synthetic Chromium worker event was exercised. No two physical device receipts. | not verified |
| R-16 | trail_private.maintenance(), close_hike, deliveries | T-31 | The first check after each threshold queued members, then linked contacts at +15 min. Retries produced no duplicates. Return suppressed later stages and removed pending alerts while preserving sent history. | met |
