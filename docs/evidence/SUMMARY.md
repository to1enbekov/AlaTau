# Experimental results | AlaTau 1.3.0

The median time from submitting a report to an authorized read on a second client was **0.90 s** with Realtime and **16.57 s** with polling every 30 seconds. The ratio of medians was **18.4**. These observations describe one setup, not field performance.

## Latencies in milliseconds

| Endpoint and raw CSV | n | Median | p95 | Min | Max | 95% CI for median |
|---|---:|---:|---:|---:|---:|---:|
| [Report via Realtime](report.csv) | 30 | 900.95 | 1098.94 | 565.09 | 1159.06 | 747.91 to 962.18 |
| [Report via 30 s polling](polling.csv) | 30 | 16570.93 | 28508.05 | 4354.61 | 28815.62 | 15711.45 to 17464.22 |
| [Member position](location.csv) | 30 | 827.57 | 979.98 | 480.46 | 1010.30 | 668.74 to 856.78 |
| [SOS activation](sos.csv) | 30 | 529.04 | 1037.95 | 504.24 | 1069.01 | 520.36 to 531.96 |
| [SOS cancellation](cancel.csv) | 30 | 524.02 | 971.10 | 485.48 | 1018.89 | 516.45 to 530.62 |
| [Offline delivery](offline.csv) | 30 | 1344.83 | 3547.63 | 1231.79 | 3654.97 | 1314.82 to 1375.60 |
| [Separation warning](separation.csv) | 30 | 517.46 | 543.83 | 480.91 | 989.74 | 512.94 to 526.99 |
| [Risk computation](risk.csv) | 30 | 0.1677 | 0.2702 | 0.1591 | 0.3818 | 0.1642 to 0.2035 |

![Realtime and polling](report-comparison.png)

![Operational latencies](latency.png)

## Delivery, detection and repeatability

| Outcome | Count | Observed | 95% Wilson interval |
|---|---:|---:|---:|
| Offline delivery after reconnect | 30/30 | 100% | 88.6–100% |
| Separation detected | 30/30 | 100% | 88.6–100% |
| False alert in close formation | 0/30 | 0% | 0–11.4% |
| Same risk result for frozen input | 30/30 | 100% | 88.6–100% |

A single fixed [input](risk-input.json) gave **61/100** on every repeat. This checks determinism, not predictive validity. The Wilson interval for repeats is descriptive. The trials share a device, so they cannot establish an independent population success rate.

## One-factor sensitivity

All five normalized factors start at 50. Each [perturbation](sensitivity.csv) was repeated 30 times. The table shows the change in the continuous score before integer display rounding. Each direction had identical median, p95, minimum, maximum and both bootstrap bounds.

| Factor | Weight | Change at −10 | Change at +10 |
|---|---:|---:|---:|
| Weather | 0.32 | -3.20 | +3.20 |
| Hazards | 0.28 | -2.80 | +2.80 |
| Difficulty | 0.16 | -1.60 | +1.60 |
| Group readiness | 0.14 | -1.40 | +1.40 |
| Daylight | 0.10 | -1.00 | +1.00 |

![Sensitivity](sensitivity.png)

## Mobile Lighthouse

Five fresh browser profiles loaded the English production build on the local Vite preview server at 127.0.0.1:4175. Lighthouse 12.8.2 used simulated mobile throttling with the device GPU disabled. A fresh profile retained the selected English locale. The measurements cover the landing page. [Five scores](lighthouse.csv) and [run summaries](../lighthouse/v4/) are included.

| Category | Mean | Sample SD | Min–max | Median | p95 | 95% CI for median |
|---|---:|---:|---:|---:|---:|---:|
| Performance | 89.0 | 0.00 | 89–89 | 89 | 89 | 89–89 |
| Accessibility | 100.0 | 0.00 | 100–100 | 100 | 100 | 100–100 |
| Best Practices | 100.0 | 0.00 | 100–100 | 100 | 100 | 100–100 |
| SEO | 100.0 | 0.00 | 100–100 | 100 | 100 | 100–100 |

The [initial five runs](../lighthouse/before-split.csv) averaged 84.8 for Performance. The final build loads the database client only when a data-dependent section is needed. Both series are retained. The comparison does not control for concurrent workstation load.

![Mobile audit](lighthouse.png)

## Method

- Runs started on 20 December 2026 UTC. Two independent Supabase Auth sessions joined a private group. A generated six-digit signup token verified each identity without sending email. No emergency number was dialled. Test sessions and fixtures were removed.
- [Network runner](../../scripts/measure.mjs) times events using one monotonic host clock. Timing starts before the client write and ends after B receives its matching WebSocket event and confirms the record by an authorized REST read. This includes network and read time. It excludes DOM rendering, human action, GPS acquisition and operating-system notification display. SOS cancellation is a verified change to cancelled_at.
- The same 30 reports were read by two paths. Six 30-second polling windows each contain five staggered submissions. The polling path ignores WebSocket events. A whole window is resampled as one block for the confidence interval. Test-owned rows were cleared between batches and the sixth report was checked for rate rejection. No rate-limit configuration was changed.
- Chromium went offline before each report entered the application IndexedDB outbox. B checked absence. Timing began at network restoration, included an explicit retry through the application dispatcher and ended at the authorized read. This does not measure a closed browser or unattended background delivery.
- [Separation and risk runner](../../scripts/field-measure.mjs) sends simulated positions through the live database. Each pair uses a close control and a separation over 300 m on the Furmanov track. Timing starts at the leader position write and ends after B receives, reads and evaluates the production warning function. The experiment excludes device sampling delay. Risk CPU time uses the application function with a fixed forecast from the hosted weather cache, two group records and a synthetic observation derived from a training row.
- Median averages the middle pair. p95 is the nearest rank (29th of 30). Intervals use 10,000 percentile bootstrap resamples with seed 130. Six groups of five trials are resampled for the network batches. Separation, CPU and Lighthouse use individual trials. The small number of independent windows limits precision. Proportions use 95% Wilson intervals.

## Limits

- Both clients ran on one Windows computer. They shared the host clock and network connection.
- The hosted Supabase server was in ap-south-1. Latencies describe this network path and region.
- Group positions were simulated on a route. The experiments exclude real GPS sampling and mountain connectivity.
- A temporary restrictive RLS policy limited reads of synthetic reports to the two test accounts during the latency experiment. The policy was removed after the test. The moderation check used the normal guest policy.
- **Not measured** — Gmail delivery and iOS Home Screen session handoff require owner SMTP and a physical device. Real mountain GPS accuracy, battery drain, carrier SMS delivery, rescue response, device-level Web Push and clinical safety outcomes are outside these experiments.

## Hosted SQL checks

[T-26 and T-31](sql-checks.json) ran in separate transactions that were rolled back. T-26 tested guest access with an active control. T-31 moved synthetic deadlines around the fixed transaction time and called trail_private.maintenance() directly. The minute job uses strict time comparisons. The first check after deadline + reserve queues members, and the first check after that threshold + 15 minutes queues linked contacts. A return clears pending alerts and stops later stages. The test covers queue state only. Physical delivery remains open under R-15.

## Reproduction

Use a dedicated linked test project with no real moderators and the migrations applied. Configure the public client variables and the authenticated Supabase CLI binary in SUPABASE_BIN. Run node scripts/measure.mjs and node scripts/field-measure.mjs from the repository root. They create temporary test identities and remove their own rows. For Lighthouse serve the production build on port 4175, then run node scripts/mobile-audit.mjs. Run python scripts/summarize.py with ReportLab and Poppler installed. Copy any earlier results before rerunning.
