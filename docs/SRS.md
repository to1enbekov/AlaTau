# Software requirements specification

AlaTau 1.3.0 supports mountain trip planning, crowdsourced observations and private group coordination in the Almaty region. These are engineering acceptance thresholds documented for this release. They were not preregistered. A received event means a matching change followed by an authorized data read. Manual emergency actions require the user. See [methods](evidence/SUMMARY.md) and [system architecture](architecture/architecture.png).

| ID | Priority | Capability | Component | Acceptance criterion |
|---|---|---|---|---|
| R-01 | High | Email identity | Auth, EmailLogin | Verify a six-digit code for each of two isolated accounts. Allow resend only after 60 s. Receive a real email in an external inbox and sign into an installed iOS PWA. |
| R-02 | High | Access and privacy | Auth, PostgreSQL RLS | All public tables have RLS enabled. A guest cannot write a hazard or view private positions. Opening a guest report form must show a sign-in prompt. |
| R-03 | High | Remote report handling | PostGIS report RPC, Reports | Classify a point over 500 m away as remote. Reject missing GPS and limit the acquisition wait to 8 seconds. An unconfirmed remote report contributes 35% of local weight. |
| R-04 | High | Crowd validation | vote RPC, hazards, risk | A nearby independent confirmation adds exactly one point for a remote report. A sixth report within 10 min is refused. Expired reports cannot affect the active feed. |
| R-05 | High | Realtime report delivery | Realtime, Data API | At least 95% of 30 accepted reports readable by client B within 5 s of submission. Median below matched 30 s polling. |
| R-06 | High | Group membership and location | Group RPC, live_locations | Two distinct accounts join the same private group. At least 95% of 30 updates readable by B within 5 s. |
| R-07 | High | Separation warning | Realtime, separation module | Detect at least 29 of 30 simulated separations over 300 m within 5 s. At most one false alert in 30 controls. |
| R-08 | High | SOS creation and cancellation | SosPage, sos_events | Require a 3 s hold. At least 95% each of 30 activations and cancellations readable by group client B within 5 s. Provide two manual fallback channels. |
| R-09 | High | Offline submission | IndexedDB outbox, dispatcher | At least 29 of 30 queued reports reach the second client within 5 s of reconnect. Zero visible before recovery. |
| R-10 | High | Risk model | risk, weather, usePlan | Identical inputs yield identical scores in 30/30 runs. p95 below 10 ms. Each +10 factor perturbation increases the unrounded score by 10 times the configured weight. |
| R-11 | High | Forecast integrity | weather cache, Routes, Week | If a current forecast is unavailable, do not recommend a departure or return a green verdict. Show update time and start time separately in Almaty time. |
| R-12 | Medium | Languages and data transparency | i18next, catalog, landing | Provide nonempty RU, KK and EN text for each key and localize all three previews per language. Label training content and exclude it from numeric risk. Obtain a documented review of the Kazakh text by a native speaker. |
| R-13 | Medium | Moderation | Admin, RLS | A report under review must be absent from the active queue. A hidden report must be invisible to guests while an active report remains readable. Guests cannot moderate. |
| R-14 | Medium | Mobile delivery | Vite, Workbox, browser shell | Mean mobile Lighthouse Performance at least 85 and Accessibility, Best Practices and SEO at least 90 each across five runs. Precache under 2 MiB. Offline shell must reopen. |
| R-15 | High | Physical push delivery | notify, browser push service | A subscribed physical Android device and an installed iOS PWA each receive and open one test alert within 60 s. |
| R-16 | High | Return deadline escalation | trail_private.maintenance(), close_hike, deliveries | If the group has not marked its return, queue notifications for members at deadline + reserve and for linked emergency contacts 15 min later. Each stage runs once on the first scheduled check after its threshold. Marking the group returned cancels pending alerts and prevents further escalation. |
