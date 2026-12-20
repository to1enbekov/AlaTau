# Acceptance test cases

These 32 acceptance cases cover unit checks, mobile browser scenarios, hosted measurements and manual reviews. Of these, 29 passed and three remain unexecuted. The suite contains 21 unit tests. Browser execution produced 21 passes and one WebKit-specific skip. [Network](../scripts/measure.mjs), [separation and risk](../scripts/field-measure.mjs), [guest](../scripts/guest-proof.mjs), [privacy](../scripts/privacy-probe.mjs) and [browser tests](../e2e/) provide the evidence.

Run the [moderation test](../supabase/tests/moderation_visibility.sql) and [return test](../supabase/tests/return_deadline_escalation.sql) separately as postgres on a migrated test database. Execute each whole file in one session with error handling enabled. A passing run returns its test ID and rolls back. See [recorded results](evidence/sql-checks.json). The SQL tests use synthetic identities and do not dispatch notifications.

| ID | Requirement | Scenario | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| T-01 | R-01 | Live OTP | Generate two test signup codes and submit each via verifyOtp. | Two six-digit tokens accepted. | Two different authenticated IDs. | pass |
| T-02 | R-01 | Auth errors | Parse expired hash and query callbacks, offline and HTTP 429. Mock an OTP send. | Localized error keys, resend disabled at 60 s. | Unit and guest browser checks passed. Delivery not exercised. | pass |
| T-03 | R-01 | External mail | Request signup and returning-user emails in an installed iOS PWA. | Open inbox, enter code and reopen a signed-in app. | Default mailer rejected template changes. No owner SMTP or physical iPhone. | not run |
| T-04 | R-02 | Guest report | Open Report from the live guest map. | Prompt appears before GPS or submit. | Sign-in prompt visible. | pass |
| T-05 | R-02 | Privacy probe | Attempt direct INSERT, then read private positions as a guest. Inspect public RLS coverage. | Writes refused, zero exposed positions, 100% RLS. | Direct insertion refused. Guest has no positions. 47/47 RLS. | pass |
| T-06 | R-03 | Remote acceptance | Submit a distant low-severity mark through the report RPC. Resubmit with null GPS. | Remote flag true. Missing coordinates refused. | Classified remote. Invalid GPS rejected. | pass |
| T-07 | R-03 | GPS timeout | Stall the geolocation callback and open a logged-in form. | Inline prompt within 8 s. | [Prompt at 7511 ms, submit disabled](evidence/functional-checks.json). | pass |
| T-08 | R-03 | Origin weighting | Compare a severity-2 hazard nearby, remote, confirmed remote and example. | 20, 7, 20, 0 hazard points. | All four assertions passed. | pass |
| T-09 | R-04 | Witness vote | Client B votes at the reported point. Read author reputation. | Confirmed and 50 to 51. | Confirmed, score 51. | pass |
| T-10 | R-04 | Abuse and expiry | Submit a sixth mark in each five-report batch. Advance a unit fixture beyond TTL. | Sixth mark refused and expired mark inactive. | Six rejections and TTL assertions passed. | pass |
| T-11 | R-05 | Report event | Write from A, await matching change and re-read as B 30 times. | At least 29 within 5 s. | 30/30, p95 1098.94 ms. | pass |
| T-12 | R-05 | Polling baseline | Read the same IDs on six 30 s boundaries. | 30 IDs observed and slower median. | 30/30, median 16570.93 ms. | pass |
| T-13 | R-06 | Invitation | Create one private hike and redeem its invite with another account. | Identical group ID for two users. | IDs matched on both runners. | pass |
| T-14 | R-06 | Live GPS | Upsert a different coordinate and verify the exact longitude on B. | At least 29 of 30 within 5 s. | 30/30, p95 979.98 ms. | pass |
| T-15 | R-07 | Lag detection | Move leader beyond 300 m, read group positions and evaluate warnings. | At least 29 of 30 warnings within 5 s. | 30/30, p95 543.83 ms. | pass |
| T-16 | R-07 | Close formation | Keep both simulated members together on track before each split. | At most one false alert. | 0/30. | pass |
| T-17 | R-08 | Manual escalation | Hold the demo SOS button for 3 s. Check telephone and encoded SMS links. | Alarm available, no automatic call or text. | Demo and manual fallback tests passed. | pass |
| T-18 | R-08 | Alarm event | Insert a test SOS in the private group and match the ID on B. | At least 29 of 30 within 5 s. | 30/30, p95 1037.95 ms. | pass |
| T-19 | R-08 | Cancellation event | Set cancelled_at on the same alarm and match its update on B. | At least 29 of 30 within 5 s. | 30/30, p95 971.10 ms. | pass |
| T-20 | R-09 | Offline recovery | Disable Chromium networking, enqueue, confirm absence, reconnect and retry. | At least 29 of 30 within 5 s after recovery. | 30/30, p95 3547.63 ms. | pass |
| T-21 | R-09 | Queue order | Inject a transient failure, duplicate and a queued cancellation in fake IndexedDB. | Owner isolation, retry and cancellation ordering preserved. | Both outbox unit tests passed. | pass |
| T-22 | R-10 | Repeatability | Freeze weather, group, report, route and time. Evaluate 30 times. | Same output and p95 under 10 ms. | 61/100 each time, p95 0.2702 ms. | pass |
| T-23 | R-10 | Factor sensitivity | Change one normalized component from 50 to 40 and 60 for each of five factors. | Signed differences match weights. | Absolute changes 3.2, 2.8, 1.6, 1.4, 1.0. | pass |
| T-24 | R-11 | Weather outage | Cache a dated forecast, simulate failure and exhaust quota. | Stale label and no suggested day when unavailable. | Weather E2E and no-green risk unit checks passed. | pass |
| T-25 | R-12 | Language coverage | Check phrase arrays and switch marketplace between KK and EN. Inspect all nine preview assets. | No missing language, localized preview and heading. | Automated assertions passed. Nine previews saved. | pass |
| T-26 | R-13 | Moderation visibility | Check the guest guard. Follow one review ID into Active, hide it from Review and check Closed. In Supabase hide a review report through the moderator RPC and read as anon alongside an active control. | A review report stays out of Active. Guests cannot moderate or see the hidden report. The active control remains visible. | Both mobile profiles excluded the review ID and moved the hidden item to Closed. The guest guard and hosted guest visibility checks passed. | pass |
| T-27 | R-14 | Mobile audit | Run five fresh English mobile Lighthouse sessions. | Means at least 85, 90, 90 and 90. | 89, 100, 100, 100. | pass |
| T-28 | R-14 | Offline startup | Install the shell, disconnect, reopen and navigate the demo. Inspect the precache. | Shell reusable. Precache below 2 MiB. | Both browser profiles passed. 1220.03 KiB. | pass |
| T-29 | R-15 | Worker routing | Dispatch a local test push and inspect the notification destination. | Worker routes SOS to its page. | Chromium passed. WebKit worker injection skipped. | pass |
| T-30 | R-15 | Physical delivery | Subscribe two real devices, trigger one test event and record receipts. | Android and installed iOS PWA each within 60 s. | No physical device or delivery receipts available. | not run |
| T-31 | R-16 | Return deadline escalation | Call trail_private.maintenance() before, at and just after deadline + 7 min reserve and again 15 min later. Retry both stages. Mark separate groups returned before, between and after stages. | Queue members first, then distinct linked contacts. No early or duplicate alerts. Return clears unsent entries and stops escalation. | Two members and two linked contacts queued once each on the first checks after their thresholds. All three return paths passed. Simulated sent history remained. | pass |
| T-32 | R-12 | Native Kazakh review | Have a native speaker review the Kazakh interface and previews, record findings and verify corrections. | Documented native review with any blocking language issues resolved. | No native-speaker review has been recorded. | not run |
