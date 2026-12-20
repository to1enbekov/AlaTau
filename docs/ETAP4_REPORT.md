# AlaTau 1.3.0 | Stage 4 report

[Site](https://alatau-diploma-nurdos.vercel.app/) · [Application](https://alatau-diploma-nurdos.vercel.app/app) · [Release](https://github.com/to1enbekov/AlaTau/releases/tag/v1.3.0) · [Android APK](https://github.com/to1enbekov/AlaTau/releases/download/v1.3.0/AlaTau.apk)

## Before and after

| Item | Before | Result and evidence |
|---|---|---|
| 1 | Email links only, raw errors | Six-digit input, translated errors, expired callbacks and 60 s resend. Two live verifications passed. Owner SMTP and template activation remain open. |
| 2 | Silent GPS waits and a 500 m rejection | Guest and GPS preflight, 7.5 s timeout, fixed footer, PostGIS origin and 35% weight before confirmation. Nearby voting and rate checks remain. |
| 3 | Two unexplained group actions | Guest explanation, sign-in and practice hike entry. |
| 4 | Contradictory previews | Shared sync, active observations and forecast cache. Loading is distinguished from a risk verdict. |
| 5 | Mixed moderation statuses and overlapping labels | Three distinct queues and one numbered route marker for the selected trail. |
| 6 | Map obstructed by hints and empty strip | Exclusive placement hint, compact start flag, edge-to-edge background and controls above the tab bar. |
| 7 | Zero hazards without explanation | Examples are explicitly excluded and the risk card explains why. |
| 8 | Hike end displayed as update time | Separate cache and departure timestamps using Asia/Almaty. |
| 9 | Generic feed links | Track and report identifiers survive a direct link. The selected observation opens from the map. |
| 10 | Empty partner board | Four read-only example hikes alongside real listings. |
| 11 | One page title and mixed-language content | Localized titles, seeded data and nine RU/KK/EN previews. Kazakh terms revised. Independent language review pending. |
| 12 | Unrelated guide portraits and plausible ratings | Initials, fictional catalog notice and no guide rating. |
| 13 | One-tap achievement looked verified | Explicit practice and self-report disclosure. |
| 14 | Empty FAQ space | Compact summary padding with an accessible tap area. |
| 15 | 5134.19 KiB precache | 1220.03 KiB. On-demand map and relief cache. Final mean Lighthouse 89/100/100/100. |
| 16 | No periodic database check | Daily GitHub Actions request for one public hazard type, no key printed. Service availability is not guaranteed. |
| 17 | No paired delivery baseline | 30 matched reports. Median 0.901 s via Realtime and 16.571 s by polling. |
| 18 | Position latency unknown | 30/30 received, p95 0.980 s. |
| 19 | Alarm and cancellation latency unknown | 30 each. Activation p95 1.038 s, cancellation p95 0.971 s. |
| 20 | No measured offline recovery | 30/30 delivered after restoration, p95 3.548 s. |
| 21 | No separation controls | 30 paired simulations, p95 0.544 s. Zero false alerts in close formation. |
| 22 | No repeatability or sensitivity log | 30 identical results. Computation p95 0.2702 ms. Five components tested in both directions. |
| 23 | Single historical mobile audit | Five fresh profiles for each series. Final means and ranges in the evidence summary. |
| 24 | No measured acceptance specification | [16 requirements](SRS.md) with thresholds and priorities. |
| 25 | No requirements-to-results map | [Traceability](TRACEABILITY.md) with 13 met, two partially met (R-01 and R-12) and one not verified (R-15). |
| 26 | Dispersed automated tests | [32 cases](TEST_CASES.md) including hosted moderation and return escalation. 29 passed. External email, physical push and native Kazakh review remain open. |
| 27 | Unstructured defect list | [21 records](DEFECTS.md) with dates, severity, root causes and commits. |
| 28 | Inline diagrams only | [Five views](architecture/) as 2800 px PNG and vector PDF, including deployment, core ER and two sequences. |
| 29 | No current inventory | [Source and service counts](STATS.md), dependency versions and test inventory. |
| 30 | No contribution log | [AI disclosure](AI_USAGE.md) separates agent actions, user input and unverified work. |
| 31 | Mixed-purpose older captures | [English thesis gallery](screenshots/thesis/) with light mode, iPhone-sized captures and separate training states. |

## Latencies in milliseconds

| Endpoint and raw CSV | n | Median | p95 | Min | Max | 95% CI for median |
|---|---:|---:|---:|---:|---:|---:|
| [Report via Realtime](evidence/report.csv) | 30 | 900.95 | 1098.94 | 565.09 | 1159.06 | 747.91 to 962.18 |
| [Report via 30 s polling](evidence/polling.csv) | 30 | 16570.93 | 28508.05 | 4354.61 | 28815.62 | 15711.45 to 17464.22 |
| [Member position](evidence/location.csv) | 30 | 827.57 | 979.98 | 480.46 | 1010.30 | 668.74 to 856.78 |
| [SOS activation](evidence/sos.csv) | 30 | 529.04 | 1037.95 | 504.24 | 1069.01 | 520.36 to 531.96 |
| [SOS cancellation](evidence/cancel.csv) | 30 | 524.02 | 971.10 | 485.48 | 1018.89 | 516.45 to 530.62 |
| [Offline delivery](evidence/offline.csv) | 30 | 1344.83 | 3547.63 | 1231.79 | 3654.97 | 1314.82 to 1375.60 |
| [Separation warning](evidence/separation.csv) | 30 | 517.46 | 543.83 | 480.91 | 989.74 | 512.94 to 526.99 |
| [Risk computation](evidence/risk.csv) | 30 | 0.1677 | 0.2702 | 0.1591 | 0.3818 | 0.1642 to 0.2035 |

The 95th percentile is the nearest rank. The 95% intervals cover the median. The [measurement protocol, raw data and charts](evidence/SUMMARY.md) document sampling, repeated measures, confidence intervals and exclusions. Network endpoints end at an authorized data read, before the browser paints. The group and route conditions were simulated using real hosted services.

## Owner actions

1. Enable the custom mail sender and paste both templates following [SETUP](SETUP.md). The hosted free default sender rejected template updates. The public sign-in path still depends on this step.
2. Test signup, returning-user login and cold launch on an installed iOS PWA. Check notification permission and receipt on Android and iOS. Keep results separate from automated browser checks.
3. Have a native Kazakh speaker review the translations. Check the [AI contribution record](AI_USAGE.md). Add actual student verification details only after completing the checks. The latency study is not field validation or a user study.
