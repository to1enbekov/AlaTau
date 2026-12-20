# 2 PRACTICAL SECTION

This section describes the development environment, the implementation of the key mechanisms, the research and test methodology and the results of the verification of AlaTau {meta.version}, using the evidence in revision {meta.commit}. Appendix A links each requirement to its evidence.

## 2.1 Development Environment and Technologies

Table <<tab:env>> lists the platforms and versions used for the implementation and the measurements. Versions of libraries are taken from the lock file of the repository at commit {meta.commit}.

::table env | Platforms, tools and versions

The main technical decisions were made by explicit criteria: zero cost for a student project and for a pilot, work without network in the mountains, delivery of events in real time, access control enforced on the server, installation without application stores and a single code base. Tables <<tab:choice>> and <<tab:choice2>> compare the alternatives that were considered for the client and for the backend.

Table <<tab:techjust>> summarises the chosen technology for every component and the reason for the choice.

::table techjust | Technologies and justification of the choice

::table choice | Comparison of client platforms by criteria

::table choice2 | Comparison of backend platforms by criteria

A Progressive Web App was chosen as the primary form because it installs from a web page on both iOS and Android, works offline through a service worker and needs no store review; Capacitor adds an Android package from the same code for functions that the browser restricts, such as background geolocation [@capacitor]. Supabase was chosen over Firebase because the data are relational (groups, members, votes) and spatial (reports near a track), which PostgreSQL with PostGIS expresses directly, while row-level security keeps authorisation next to the data. MapLibre with OpenFreeMap vector tiles and the AWS Terrain Tiles elevation data gives a free 3D map without a usage key [@maplibre; @openfreemap; @terrain_tiles]. Open-Meteo provides forecasts at several altitudes without a key [@openmeteo].

The platform uses only open or synthetic data. Fifteen route tracks were derived from OpenStreetMap ways and enriched with elevations from the digital elevation model; the list and the licences are documented in docs/DATA.md. Weather forecasts are requested from Open-Meteo for three altitudes per route through the server-side weather function and cached for one hour. The hazard examples shown to guests are synthetic and labelled "example"; they are excluded from the risk index. The measurements used two dedicated test accounts and synthetic reports, positions and SOS events, which the measurement script deleted after the run. No personal data of real users were collected for this note.

## 2.2 Frontend Implementation

**Architecture of the client.** The client is a single-page application (SPA): the browser loads one HTML page and React renders all screens, while React Router changes the URL and the visible screen without reloading the page. The landing page and the application shell are loaded lazily (React.lazy), so the first screen does not download the 3D map or the relief model. Vercel and, offline, the service worker return the same index.html for every deep link, so a link to /app/routes or /app/sos opens the right screen directly.

**Routes and screens.** /app (map with hazards and the report sheet), /app/group (group, chat, checkpoints), /app/sos (SOS, coordinates, first aid), /app/routes (routes, risk index, seven-day comparison, offline packages), /app/profile (profile, medical card, emergency contacts, settings) and /admin (moderation and statistics). The tab bar with five items is the main navigation; the legacy marketplace pages remain under separate routes.

**Component structure.** The code is divided by responsibility: src/pages (landing and legacy pages), src/trail (the safety application: MapPage, Map3D, Markers, Reports, GroupPage, SosPage, Routes, Week, Admin, Sheet and other screen components) and plain JavaScript modules without UI (state.js, dispatch.js, outbox.js, hazards.js, risk.js, separation.js, geo.js, weather.js). Business rules are therefore testable without a browser.

**State and hooks.** Shared state (reports, groups, positions, messages, SOS, network status) is kept in one small store in state.js and read by components through the custom hook useTrail, built on useSyncExternalStore. Local UI state uses useState, side effects such as Realtime subscriptions, GPS watching and timers use useEffect, and useRef keeps map instances and watch identifiers; custom hooks usePlan and useWeather prepare the hike plan and the forecast.

**Interaction with the backend.** The client uses the Supabase JavaScript client: HTTPS requests to the Data API and RPC functions with the user's JWT, a WebSocket subscription for Realtime events of the user's group, and Storage for photos. The session issued after the e-mail code is kept by the Supabase client in the browser storage of the device; the Android build uses the PKCE flow. Every write goes through the outbox (Section 2.7), so a network error never loses the action.

**Errors, accessibility and offline.** Authentication errors are translated into clear messages in three languages (expired code, rate limit, no network); a missing GPS fix stops after 8 s with an explanation; the interface shows the network state, the number of actions waiting to be sent and the time of the last synchronisation. The main controls use touch targets of at least 44 px, colours follow the iOS palette with a dark theme, statuses are shown by text and icons and not only by colour, and the main safety screens work without sound.

## 2.3 Backend Implementation and API

**Architecture of the server side.** The backend is a managed backend-as-a-service (Supabase) organised in modules instead of a hand-written monolith: PostgreSQL holds the data and the business rules as PL/pgSQL functions, PostgREST exposes tables and functions as a REST API, Realtime streams changes, three Edge Functions (Deno) perform tasks that need secrets or external calls, and pg_cron runs maintenance every minute. Keeping the rules in the database means that every client, including a modified one, must pass the same checks; the limitation is that complex logic in SQL is harder to debug, which is compensated by SQL tests.

**Project structure.** supabase/migrations contains the schema, row-level security policies, RPC functions and the scheduled job ({stats.migrations} migrations); supabase/functions contains notify (Web Push), weather (forecast proxy with a one-hour cache) and guide (optional language-model assistant); supabase/tests contains SQL tests of escalation and moderation.

**Processing of a request.** For a hazard report the client sends POST /rest/v1/rpc/report with the JWT and a JSON payload (UUID, type, severity, point, GPS position, time). PostgREST checks the token and calls the function report, which validates the session, the time and the rate limit, looks for a duplicate, classifies a remote report with PostGIS, inserts the row and returns the UUID; the insert triggers a Realtime event to the members who are allowed to read it. Figure <<fig:activity>> shows the full flow with alternative branches, and Table <<tab:endpoints>> lists the main endpoints.

::figure ../build/diagrams/activity.png | Activity diagram of submitting a hazard report | 16 | activity

::table endpoints | Main API endpoints of the platform

**HTTP status codes and errors.** A successful RPC call returns 200 and an insert 201. A missing or expired token returns 401; a request rejected by row-level security returns 403; an exception raised in a function (for example the rate limit) returns 400 with a message; a repeated insert with the same UUID returns 409, which the outbox treats as already delivered. The Edge Functions return 400 for invalid input, 405 for a wrong method, 429 when the per-user limit of the assistant is reached and 503 when the forecast provider is unavailable.

**Security.** Each mechanism closes a specific risk: TLS (HTTPS, WSS) prevents interception of positions and SOS on the way; the JWT proves who sends a request, so a user cannot act on behalf of another; row-level security makes the database itself refuse to return positions, messages or medical data to anyone outside the group, even if the client code is modified; secrets (service key, VAPID private key, language-model key) exist only in Edge Functions and never reach the browser; rate limits (5 reports per 10 minutes, 4 SOS per 5 minutes) limit spam and accidental floods.

## 2.4 Implementation of the Hazard Report Lifecycle

This subsection and the following ones describe how the key mechanisms are implemented. The domain logic is concentrated in a few small modules of the client (src/trail/hazards.js, risk.js, separation.js, outbox.js, dispatch.js) and in PostgreSQL functions of the migrations; fragments of the code are given in Appendix E. The repository contains {stats.migrations} SQL migrations that define {stats.tables} tables, all with row-level security enabled (test case T-05), and {stats.edge_functions} Edge Functions ({stats.edge_function_names}).

A report contains a type, a point, a severity from 1 (low) to 4 (critical), an optional description and photo, the altitude and the time of observation. It is submitted through the RPC function report, which checks the session, the time (not more than 2 minutes in the future), the rate limit of {code.report_limit} reports per 10 minutes per user and looks for a duplicate: a report of the same type within 60 m that is less than one hour old is returned instead of creating a new one. If the GPS position supplied by the device is more than 500 m from the reported point, the report is stored as remote ("remote, not verified"). A report with a photo or with a link or a spam word in the description is stored in the review state: until a moderator confirms or hides it, only its author and the moderators can see it. The photo is reduced on the device to at most 1280 px and stored in a private bucket.

Every type has its own lifetime (TTL), from {code.ttl_min} hours for a thunderstorm to {code.ttl_max} hours for a spring or a shelter (Table <<tab:ttl>>). The expiry time is the observation time plus the TTL; the scheduled job marks expired reports every minute.

::table ttl | Lifetime of report types

Other users vote "still there" or "no longer there". Each vote has a weight that depends on the voter's reputation τ (0…100), and the report changes its state according to the sum

::eq S = Σ vᵢ · (0,5 + τᵢ / 100),   vᵢ ∈ {+1, −1} | vote

where vᵢ is +1 for a confirmation and −1 for a denial. The report becomes "confirmed" when S ≥ 1 and "closed" when S ≤ −2; otherwise it keeps its state. The author cannot vote on his or her own report, one user has one vote per report, and closed, expired and hidden reports do not change state. Thus two confirmations of users with average reputation 50 confirm a report, while closing it needs at least two denials of users with full reputation or three of average users, which makes it harder to remove a true warning than to confirm it.

When a report becomes confirmed, the reputation of its author grows by 3 points; when it is closed, it falls by 5 points. For a remote report the changes are +1 and −2. Reputation is limited to the range 0…100 and starts at 50. A moderator can hide a report or publish an official warning that is shown to all users.

::figure ../build/pair_map_report.png | Main map with crowdsourced hazards and 3D relief (a) and the hazard report form (b) | 12.5 | shot-report

## 2.5 Group Coordination and Separation Detector

A leader creates a hike through the RPC start_hike with the route, start time, control return time, separation threshold in metres and escalation buffer in minutes; the function creates the group, adds the leader and an invitation token. Other users join by a link or QR code with the RPC join_hike. A member sends the position to the table live_locations only after consent and only while the hike is active; the adaptive interval is chosen in the settings. Row-level security shows a position only to members of the same active group and only if it is not older than 15 minutes; the job deletes positions after the return and 12 hours after the control time.

The separation detector (src/trail/separation.js) runs on every device whenever positions change. For every member it computes the distance to the leader and the distance to the route line. A warning "split" is produced when the distance to the leader exceeds the threshold set by the leader, and a warning "off trail" when the member is more than 150 m from the line. The warning is shown to the leader and to the member, with the name and distance. Because it runs locally on the positions already received through Realtime, the detector itself adds no network round trip.

Members can check in at checkpoints, write to the group chat with quick messages ("All good", "Break", "Need help", "Slow down"), and the leader can send the command "Regroup!". Chat messages and check-ins go through the same outbox as reports.

::figure ../build/pair_group.png | Group members with a separation warning (a) and checkpoints with progress (b) | 12.5 | shot-group

## 2.6 Escalation of a Missed Return Time

For R-16 the group record stores a return deadline and a reserve in minutes (the buffer). The function maintenance, started by pg_cron every minute, finds groups that have not marked the return: when the current time exceeds deadline + buffer, it creates notifications for all members (stage 1), and on the first check after deadline + buffer + 15 minutes it queues alerts for linked emergency contacts (stage 2). The message contains the hike title, the route and the last known coordinates with time, or "no GPS". The notifications are written to the table deliveries with a unique event key, so that repeated runs do not duplicate them; the Edge Function notify claims them in batches and sends Web Push messages, with up to eight attempts. When the group presses "We are back", positions are deleted and unsent escalation messages are removed. On Android the application additionally schedules a local reminder at the control time. The verification of R-16 by the SQL test supabase/tests/return_deadline_escalation.sql (test case T-31) is described in Section 2.11; it checks the notification queue, not the delivery of messages to phones.

## 2.7 SOS and Offline Delivery

The SOS screen requires holding the button for three seconds, with a ring progress indicator and vibration, to prevent accidental activation. The user chooses the situation (injury, lost, weather, other). The application requests a GPS fix with a timeout and creates an SOS event with coordinates, altitude and accuracy. The event is written to the outbox and sent to the table sos_events; the group receives it through Realtime and as a push notification, and the medical card of the sender becomes visible to the group for the duration of the SOS. The server limits SOS events to four per five minutes per user and rejects stale events.

Independently of the network, the screen shows the coordinates in decimal degrees and in degrees–minutes–seconds with a copy button, a button that opens a call to 112, the single emergency number of Kazakhstan [@mchs_112], and a button that opens an SMS draft with the coordinates; the call and the SMS are always started by the user. A false alarm is cancelled with one button; the cancellation is delivered through the same channel. If the SOS has not left the device yet, it is removed from the queue; otherwise the cancellation is queued after the SOS. The application includes offline first-aid cards (injuries, hypothermia, altitude sickness, avalanche, thunderstorm, lost trail) based on recognised sources.

::figure ../build/pair_sos.png | SOS screen with the hold-to-send button and coordinates (a) and an active SOS with the false-alarm button (b) | 12.5 | shot-sos

All write actions of a signed-in user (reports with photos, votes, check-ins, chat messages, SOS and its cancellation) are first stored in the object store actions of the IndexedDB database alatau-queue with a key made of the owner, the type and the UUID of the record (src/trail/outbox.js). The dispatcher (src/trail/dispatch.js) tries to send the queue when the network returns, when the application becomes visible and on a timer. The queue is processed in the order of creation, and a cancellation of an SOS is never sent before the SOS itself.

For each failed attempt the delay grows exponentially, min(300 s; 2 s · 2ⁿ) after n attempts. Errors that cannot be fixed by retrying (access denied, validation errors) and the tenth failed attempt mark the record as failed, and the interface shows it. Because records have client-generated UUIDs, a repeated insertion after a lost acknowledgement produces a uniqueness error, which the dispatcher treats as a successful delivery for SOS events, messages, check-ins and votes; reports are deduplicated by their UUID in the RPC. An SOS older than two hours is not sent automatically. The interface shows the number of actions waiting to be sent, the network state and the time of the last synchronisation. The service worker, generated with Workbox [@workbox], caches the application shell; a route can be downloaded for offline use with its track, elevation model, hazards and first-aid cards.

## 2.8 Intelligent Components and Integration

**Decision support without a trained model.** The "intelligent" part of AlaTau is decision support: the risk index (Section 1.7) and the reputation-weighted report lifecycle turn heterogeneous inputs — forecast, crowd reports, route, group and daylight — into a single explainable assessment. No machine-learning model was trained in this project, and none is claimed: there is no labelled dataset of incidents in the Ile-Alatau, and a deterministic formula can be tested exactly (M-6 showed identical results in all repetitions).

**Optional language-model assistant.** The Edge Function guide can call an OpenAI-compatible language model (LLM, large language model) to answer questions about a route, summarise the day or pre-check the text of a report. The model, its address and key are configured only on the server; without a key the function returns a rule-based answer, so the application works without it. The quality of the assistant was not evaluated and it does not influence any safety decision.

**Integration of the components.** The main integration scenario is the delivery of a hazard report: the client of member A writes the report through the RPC, PostgreSQL stores it, Realtime pushes the change to member B, client B re-reads the row under its own permissions and updates the map, the risk index and the separation detector locally. Figures <<fig:seq-report>> and <<fig:seq-sos>> show this sequence and the sequence of an SOS and its cancellation; both were exercised end to end by the measurements M-1 and M-3.

::figure ../../architecture/report-realtime.png | Sequence diagram: report submission and live delivery | 16 | seq-report

::figure ../../architecture/sos.png | Sequence diagram: group SOS and cancellation | 16 | seq-sos

## 2.9 User Interface and Demonstration Mode

The demonstration mode fills the application with synthetic data and plays a seven-step scenario: a group of four starts on a real track, one member falls behind and a separation warning appears, a rockfall report is created and confirmed, and finally an SOS is sent and cancelled. Speed can be changed. In this mode the client has no database connection and all events change only the local state, so the demonstration works without internet and never contacts external recipients. It is the fallback for the defence.

The interface follows the iOS design language: system font stack, large titles, glass tab bar, spring animations and automatic dark theme; the palette is defined by design tokens with the primary green #34C759 and red #FF3B30 for SOS. The tab bar contains Map, Group, SOS, Routes and Profile. The interface is available in Russian, Kazakh and English; English screenshots are used in this note (Figures <<fig:shot-report>>–<<fig:shot-sos>> and Appendix D). A landing page at the root of the site explains the project and offers installation instructions for iOS and Android and a download of the APK.

## 2.10 Research Methodology and Ethics

The work follows an engineering design-and-verify cycle. Section 1.5 defines acceptance criteria for the {req.total} requirements, Sections 2.4–2.9 describe the implementation, and in Sections 2.11–2.12 repeated measurements assess latency and reliability while browser and SQL tests assess behaviour, including the sequence of alerts for an overdue group. The status of a requirement is decided only by the evidence: "met" when its acceptance criterion holds in the executed tests and measurements, "partially met" when only a part of the criterion could be checked, and "not verified" when the necessary test could not be carried out. A status always refers to the tested environment.

The hypothesis concerns delivery time and offline delivery (Introduction). It is operationalised by four measurements: M-1 (hazard report from client A to client B), M-2 (member position), M-3 (SOS and its cancellation) and M-4 (report created offline and delivered after reconnection). Three further measurements verify other requirements: M-5 (separation detector), M-6 (risk index) and M-7 (Lighthouse audit).

Measurements M-1…M-4 were performed on {meta.measured_on} by the script scripts/measure.mjs against the hosted Supabase project of the platform. Two separate test identities A and B were created in Supabase Auth and each was verified with a generated six-digit sign-up code through the same verifyOtp call that the application uses (no e-mail was sent), so that every request passed through authentication, row-level security and Realtime as for real users. A temporary restrictive policy isolated the synthetic test reports from other accounts; all fixtures, sessions and the temporary policy were removed after the run. Timing used one monotonic clock of the host on which both clients ran. User A created a hike and user B joined it with an invitation token. Client B subscribed to changes of the tables hazard_reports, live_locations and sos_events. For each trial the script recorded the time from the moment A started the request until B received the matching change event and then re-read the row through the Data API (to make sure the change was visible under B's permissions). The baseline for M-1 was measured on the same 30 reports: client B also queried the reports table every 30 s, ignoring the WebSocket events, and the latency of each report was the time until the first poll that returned it. The reports were submitted in {method.windows} polling windows of 30 s with five staggered submissions each.

For M-4 the script opened the real client code (modules state.js, outbox.js and dispatch.js) in a Chromium browser controlled by Playwright, switched the browser context offline, submitted a report, checked that it was stored in the outbox and not visible to B, switched the network on and measured the time until the outbox was empty and B could read the report. M-5 (script scripts/field-measure.mjs) sent simulated positions of a group on the Furmanov Peak track through the live database; each trial consisted of a control with all members close together and a separation of more than 300 m, and the time was measured from the write of the leader's position until client B had received, read and evaluated the production warning function. M-6 executed the risk function 30 times on a fixed input taken from the hosted forecast cache, and 30 times for each component shifted by −10 and +10 points from a baseline of 50. M-7 ran Lighthouse {versions.lighthouse} with simulated mobile throttling five times, each in a fresh browser profile, on the landing page of the production build served locally.

Each measurement except M-7 was repeated {method.repeats} times. For latencies the note reports the median, the 95th percentile (p95, nearest rank, i.e. the 29th of 30 sorted values), minimum, maximum and a 95 % confidence interval of the median obtained by the percentile bootstrap with {method.bootstrap} resamples and a fixed seed [@efron]; for the network series whole blocks of five consecutive trials are resampled, because trials of one polling window are not independent. For proportions (share of deliveries, share of events within 5 s) the 95 % Wilson score interval is used. The same procedure is implemented in the repository script scripts/summarize.py, so that the numbers in this note and in docs/evidence/SUMMARY.md coincide. The status of a requirement is decided by applying its acceptance criterion from the specification to the observed sample (for example, "at least 95 % of 30 events within 5 s"). The confidence intervals are reported in addition, to show how far the result can be generalised: with 30 trials and no failures the lower 95 % bound of a success rate is only about 88 %, and a claim that the true rate is at least 95 % would require at least {method.zero_failure_n} consecutive successful trials. This difference is discussed among the limitations in Section 2.13.

The platform touches safety and personal data, so the following rules were applied during development and testing:

- location is shared only with the consent of the member, only during an active hike and is deleted after the return or at the latest 12 hours after the control time; row-level security hides positions older than 15 minutes;
- medical information is visible only to the owner and, during an active SOS of the owner, to members of the same group;
- the application never calls rescue services automatically; the call to 112 and the SMS are started by the user, and the training SOS in the demonstration mode does not contact anybody;
- test SOS events were sent only between test accounts; no calls or messages to 112 or to real contacts were made;
- the database of the free Supabase tier is located outside Kazakhstan, while the Law on Personal Data requires storage of personal data on the territory of Kazakhstan [@pd_law]; therefore only synthetic data were used, and an approved hosting arrangement is a condition for a deployment with real users;
- a field test with people will be carried out only with written consent, in a safe area and with the anonymisation described in the consent form (Consent_Form.docx); first-aid cards in the application are based on recognised sources and state that they do not replace medical help [@nhs_hypothermia; @nhs_altitude; @avalanche_rescue; @nws_lightning].

## 2.11 System Testing

The repository contains four kinds of automated checks, including {tests.unit_files} unit test files with {tests.unit_cases} test cases (Vitest), {tests.e2e_files} end-to-end specifications run by Playwright on emulated iPhone 15 and Pixel 8 profiles, SQL tests of database rules (supabase/tests) and live scripts that use two real accounts against the Supabase project. The test cases are listed in Appendix B; Table <<tab:testsum>> summarises their results.

::table testsum | Summary of test cases by type and result

{tests.summary_text}

**Return deadline escalation (R-16, T-31).** The SQL integration test called trail_private.maintenance() with a seven-minute reserve. It moved the deadlines of synthetic groups to check both sides of each threshold. At the first check after the deadline plus the reserve, the queue contained one alert for each of two members. At the first check more than 15 minutes after that threshold, the queue gained one alert for each of two distinct linked emergency contacts. Repeated checks created no duplicates.

Marking a group as returned before, between or after the two stages prevented further escalation and cleared unsent alerts. A row marked as sent for the test remained in the history. The test rolled back the transaction. It sent no real messages. T-31 verifies the notification queue only. Receipt on physical phones remains unverified under R-15.

## 2.12 Measurements and Results

Table <<tab:measure>> summarises measurements M-1…M-7. Every latency measurement was repeated {method.repeats} times on {meta.measured_on}; the raw data are in docs/evidence/*.csv and the analysis script in docs/thesis/scripts.

::table measure | Results of measurements (30 repetitions each unless stated)

### 2.12.1 Hazard report delivery (M-1) compared with polling

{m.M1.text}

::figure ../build/charts/m1_report_vs_polling.png | Delivery time of a hazard report from client A to client B: Realtime (n = {m.M1.n}) versus polling every 30 s (n = {m.M1.base_n}) | 15 | chart-m1

### 2.12.2 Position, SOS and cancellation (M-2, M-3)

{m.M2.text}

{m.M3.text}

::figure ../build/charts/m2_m3_latency.png | Delivery time of a member position, an SOS event and its cancellation (n = {method.repeats} each); dashed line – threshold 5 s | 15 | chart-m23

### 2.12.3 Offline outbox (M-4)

{m.M4.text}

### 2.12.4 Separation detector (M-5)

{m.M5.text}

### 2.12.5 Risk index (M-6)

{m.M6.text}

::figure ../build/charts/m6_sensitivity.png | Sensitivity of the risk index to a ±10-point change of each component | 14 | chart-m6

### 2.12.6 Lighthouse audit (M-7)

{m.M7.text}

::figure ../build/charts/m7_lighthouse.png | Lighthouse mobile scores, mean of five runs; dashed lines – thresholds 85 and 90 | 12 | chart-m7

### 2.12.7 Status of requirements and defects

Table <<tab:status>> gives the status of each requirement strictly according to the tests and measurements above. The full traceability matrix with test identifiers is in Appendix A.

::table status | Status of requirements after verification

{req.summary_text}

During the development and the verification {defects.total} defects were recorded in the defect log (Appendix C): {defects.by_severity}. {defects.open_text} {defects.examples_text}

## 2.13 Evaluation of the Developed System

### 2.13.1 Limitations and threats to validity

The results must be read with the following limitations.

- **Test environment.** Both clients shared one Windows computer in Almaty and one network connection; the Supabase server ran in ap-south-1. These times describe that network path and include the trips to the Supabase cloud and back, but not a mobile network. Mobile networks in the mountains have higher latency, packet loss and no coverage in many valleys; the measured values are therefore a lower bound for real conditions, and the field test is required to confirm them.
- **Report visibility.** A temporary restrictive row-level security policy isolated synthetic reports during the latency trials. The team removed it after testing. T-26 checked guest access under the normal policy.
- **Two clients, low load.** Only two clients were connected and only one group was active. The behaviour under many simultaneous groups and the limits of the free Supabase plan were not tested.
- **Emulated offline mode.** M-4 switched the network off in the browser context of Chromium. It does not reproduce a phone that loses coverage, a closed application, an operating system that suspends background work or iOS restrictions on background execution.
- **Simulated positions.** M-5 used simulated coordinates; GPS error in forests and canyons can produce false separation warnings that the simulation does not show.
- **Sample size.** With 30 trials and no failures the lower 95 % bound of a success rate is {m.M4.share_ci_low} %, below 95 %; the acceptance criterion of R-09 is defined on the observed sample (at least 29 of 30), and a population claim would need at least {method.zero_failure_n} consecutive successes (Section 2.10).
- **Risk index validity.** M-6 verifies determinism and sensitivity, not correctness: the weights are expert choices and were not calibrated on incident data.
- **No users yet.** Usability, the comprehension of report statuses and the effect on decisions of hikers were not studied; the study protocol is prepared, but participants have not been involved.
- **Lighthouse conditions.** The audit was run on the landing page of the production build served on the local computer with simulated mobile throttling, not on the deployed site and not on the screens of the application. An earlier series before a change of code splitting averaged {m.M7.before_split} for Performance, so the margin to the threshold of 85 is small.
- **Push delivery.** The escalation of a missed return time was verified at the level of the notification queue in the hosted database (R-16, test case T-31); no messages were sent to real people, and the delivery of Web Push messages to locked phones was not measured (R-15).

Table <<tab:quality>> summarises the final assessment of quality: what was evaluated, by which method and with which result.

::table quality | Final assessment of quality

### 2.13.2 Verification of the hypothesis

{hypothesis.text}

### 2.13.3 Readiness of the work

We used the eight weights in section 6 Г of the methodological guidelines (Table <<tab:readiness>>). Each section score estimates how much of its planned content we have written and supported with evidence.

::table readiness | Readiness of the work by sections

Each contribution equals the section weight multiplied by its estimated completion and divided by 100. The sum is {readiness.total_exact} %, or {readiness.total} % rounded, {readiness.verdict}. This estimate covers the written work and its evidence. It differs from the share of requirements met. The conclusion lists the remaining work.
