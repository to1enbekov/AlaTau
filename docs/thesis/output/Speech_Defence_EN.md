# Pre-defence speech — AlaTau (English)

About 10 minutes (16 slides + backup). All numbers come from facts.json. Everyone presents their own area.

## Who is responsible for what, and how we defend

| Student | Area | What was done in this area | Slides | Answers questions on |
|---|---|---|---|---|
| Kanatbek Nurdos | Lead, literature and methodology | work split; literature review (48 verified sources) and analysis of analogues; measurement methodology and data plan; assembly of the report, presentation and AI declaration | 1, 2, 3, 4, 6, 16 | relevance and novelty; analogues; measurement method (30 repetitions, median, p95, confidence interval); use of AI; plan before the final defence |
| Yeldossuly Suleimen | Backend, database and integrations | Supabase: 47 tables, 17 migrations, 87 RLS policies; RPC functions for reports, votes, moderation and hikes; Realtime; pg_cron (report expiry and escalation); 3 Edge Functions (guide, notify, weather) | 8, 9, 10 | architecture and component failures; WebSocket vs REST; security (JWT, RLS, secrets, limits); vote formula; escalation; delivery in 0.90 s |
| Tajibayev Assylbek | Mobile front end and interactions | React SPA: MapLibre map with 3D relief, hazard report, group screen, SOS with coordinates, routes and risk index; IndexedDB offline queue; PWA and APK (Capacitor); demo mode | 11, 13, 14 | why PWA and not native; offline operation; separation detector on the phone; accessibility; installation; live demo |
| Tazhgaliyev Tair | Requirements, tests and study instruments | specification of 16 requirements (ISO/IEC/IEEE 29148) and traceability matrix; 32 acceptance scenarios; log of 21 defects; consent form and field-test protocol | 5, 7, 12, 15 | where the 5-s threshold comes from; how it was verified; requirement statuses; what is not verified and why; the risk index is not a probability; limitations |

- Kanatbek Nurdos opens (slides 1–4, 6), then Tazhgaliyev Tair (5, 7), Yeldossuly Suleimen (8–10), Tajibayev Assylbek (11 and the live demo), Tair (12), Assylbek (13–14), Tair (15), and Nurdos closes (16).
- Questions are answered by the owner of the area (table above). Nurdos, as the lead, hands them over: "This question will be answered by …".
- If someone stalls, a colleague adds one sentence without interrupting. If you do not know, say honestly: "This is not verified yet; it is planned before the final defence."
- The code was written by an AI agent following our tasks, so everyone must be able to explain their part: what it does, why it is built this way and how it was verified.

## Slide 1. Title · 0:30 · Kanatbek Nurdos

Good afternoon, dear members of the committee. We are the team of group IT2-2310. The topic of our diploma project is "Development of a Mobile Platform for Mountain Tourism Safety Based on Crowdsourcing and Tourist Group Coordination". The platform is called AlaTau. In short: hikers mark hazards on a shared map, the group sees each other in real time, and an SOS reaches the group in about one second.

## Slide 2. Aim and objectives · 0:40 · Kanatbek Nurdos

The aim of the work is to develop and verify a mobile platform that brings together hazard reports from hikers, coordination of a group during a hike, and an SOS that works with poor connectivity. To reach this aim we solved six tasks. We analysed scientific sources and existing applications. We wrote a specification of 16 requirements with measurable thresholds. We designed the architecture. We implemented the report lifecycle, group coordination, SOS and the offline queue. We designed a transparent risk index. And finally, we verified the system with tests and repeated measurements.

## Slide 3. Students in the team · 0:25 · Kanatbek Nurdos

The work was done by a team of four. The slide shows who was responsible for what: literature review and methodology, the backend and the database, the mobile interface, and requirements and testing. The requirements, the architecture and the integration checks we agreed on together.

## Slide 4. Relevance · 1:00 · Kanatbek Nurdos

Why does this topic matter? According to the Department of Emergency Situations, as reported by Kazinform, in 2025 rescuers carried out 410 search and rescue operations in the mountains of Almaty and rescued 617 people. Ile-Alatau National Park had about 945.9 thousand visitors in 2025. At the same time, a fresh rockfall or a washed-out river crossing is known only to the people who saw it: warnings get lost in chats. The leader does not see that a member has fallen behind, and a missed return time is noticed too late. Many valleys have no mobile internet at all. Since October 2026 Almaty has the Almaty Hike registration service, but it informs rescuers about the plan; it does not help the group on the trail.

## Slide 5. Object, subject, hypothesis · 0:25 · Tazhgaliyev Tair

The object of the research is the process of exchanging safety information and coordinating tourist groups in the mountains. The subject is software methods for crowdsourcing hazards, real-time group coordination and delivery without a network. Our hypothesis is measurable: delivery through Realtime with a local queue brings a report, a position and an SOS to the group within 5 seconds in 95 percent of cases, at least five times faster than polling every 30 seconds, and delivers at least 95 percent of reports created offline.

## Slide 6. Analogues and novelty · 0:45 · Kanatbek Nurdos

We compared AlaTau with existing applications. FriendHike helps to find hiking partners and already knows the Almaty routes, but hazard reports and SOS are not described. AllTrails Live Share sends your location to contacts through a link; it is not a group map. Varsom RegObs in Norway is the best example of collecting hazard observations, but it does not coordinate groups. Our novelty is the combination for one group on one route: reports with a lifetime and weighted votes, a live group map with warnings, escalation of a missed return time, and an SOS without internet.

## Slide 7. Roles and functions (use case) · 0:35 · Tazhgaliyev Tair

The use case diagram shows five roles. A guest views the map and the risk index. A hiker reports hazards, votes, joins a hike and sends an SOS. A leader creates a hike with a control return time and invites members. A moderator works with three queues of reports. An emergency contact receives escalation messages.

## Slide 8. System architecture · 1:10 · Yeldossuly Suleimen

This is the key slide: the architecture. The system has three tiers. On the phone runs one React application, either as an installable PWA on iOS and Android, or as an APK built with Capacitor. The safety logic also runs on the device: the risk index and the separation detector, together with the offline layer, which is a service worker and a queue in IndexedDB. Vercel only serves static files. Supabase stores the data: PostgreSQL with PostGIS and row-level security policies. Realtime sends changes to group members immediately over WebSocket. A pg_cron job runs every minute and handles report expiry and escalation. Edge Functions send Web Push and cache the weather forecast. External services are the map tiles, Open-Meteo, push services and the mobile network for 112 and SMS. If there is no network, actions wait in the queue, and the call and SMS are always available.

## Slide 9. Key algorithms · 0:55 · Yeldossuly Suleimen

Our key decisions. First, push instead of polling. Second, transparent rules instead of a trained model, because there is no labelled incident data for Ile-Alatau. A report is confirmed when the reputation-weighted sum of votes reaches one, and it is closed at minus two. Each hazard type has its own lifetime, from 3 hours for a thunderstorm to 720 hours for a spring. The separation detector compares the distance to the leader with the threshold set by the leader, and the distance to the track with 150 metres. The risk index is a weighted sum of weather, hazards, route difficulty, group readiness and daylight. Escalation has two stages: first the group members, and 15 minutes later the emergency contacts.

## Slide 10. Results: delivery of events · 1:10 · Yeldossuly Suleimen

Now the results. We repeated every measurement 30 times on the production server with two accounts. Through Realtime, a report reached the second member in a median time of 0.90 seconds, with a 95th percentile of 1.10 seconds. The same reports with polling every 30 seconds took a median of 16.57 seconds, so Realtime is 18.4 times faster. For positions the 95th percentile was 0.98 seconds, for SOS 1.04 seconds, and for cancelling an SOS 0.97 seconds. All 30 reports created offline were delivered after the connection came back. The separation detector fired 30 times out of 30, with 0 false alarms. Why do 5 seconds matter? At 4 kilometres per hour a hiker covers about 5.6 metres in that time, so the group learns about a hazard while it is still close.

## Slide 11. Results: the application · 0:40 · Tajibayev Assylbek

These are the real screens of the application: the map with hazard reports and 3D relief, the report form, the group with a separation warning, and the SOS screen with coordinates and buttons to call and send an SMS. If time allows, we will show one scenario live: a report sent from a phone appears on the laptop without refreshing the page. If there is no connection, we have a video and the offline demo.

## Slide 12. Results: testing · 0:40 · Tazhgaliyev Tair

The final quality assessment. 29 of 32 acceptance scenarios passed. Three were not run, because they need real phones, an external mailbox and a native Kazakh speaker. An SQL test confirmed the escalation at the level of the notification queue. Lighthouse on the mobile profile gave Performance 89 and Accessibility 100. We have not yet done a usability study with hikers, and we state this openly as a limitation.

## Slide 13. Developed solution · 0:30 · Tajibayev Assylbek

Our solution consists of four blocks: crowdsourced reports with verification, real-time group coordination, SOS with escalation of a missed return, and offline mode with the risk index. We wrote the requirements according to ISO/IEC/IEEE 29148, and we store only synthetic data, in line with the Law of Kazakhstan on personal data.

## Slide 14. Expected effect · 0:30 · Tajibayev Assylbek

The practical effect: safety events reach the group 18.4 times faster than with polling, with a median of 0.90 seconds, and not a single offline report was lost. The platform is already available as a website, a PWA and an APK. Field approbation is planned before the final defence.

## Slide 15. Conclusions · 0:45 · Tazhgaliyev Tair

Conclusions. The hypothesis is confirmed under laboratory conditions. Of 16 requirements, 13 are met and 2 are partially met: sign-in by e-mail to an external mailbox and proofreading of the Kazakh text. 1 is not verified yet: push notifications on real phones. The readiness of the work according to the methodology is 87 percent. Before the final defence we will run a field test on iPhone and Android, connect our own mail server, check push notifications and run a pilot with participants who give their consent.

## Slide 16. Thank you · 0:10 · Kanatbek Nurdos

Thank you for your attention. We are ready to answer your questions.

# Demonstration

1. Before the defence: open the site and the offline demo on the laptop, sign in on the phone and the laptop to the same hike, check the internet; keep the video from the demo folder open in a second tab.
2. Scenario (1–2 minutes): on the phone tap "Report" → type "Rockfall" → severity → "Send".
3. On the laptop the report appears on the map without a page refresh (about 1 s) — this is exactly measurement M-1.
4. If time allows: switch the phone to airplane mode and create a report — it waits in the queue as "waiting to send"; switch airplane mode off — the report is sent.
5. If the internet does not work: Profile → "Demo" — an offline simulation of a group of four (separation, rockfall, SOS), or the video.
6. Do not send a real SOS and do not call 112 — show the screen and explain it.

# Committee questions — prepared answers

**Why this topic? Why is it relevant?**

In 2025 there were 410 rescue operations and 617 people rescued in the mountains of Almaty (Kazinform, 23.12.2025). Hazard information gets lost in chats, and nobody monitors the group on the trail.

**What is new in your work?**

The combination for one group on one route: reports with a lifetime and weighted votes, a live group map with warnings, escalation of a missed return and an SOS without internet. The individual techniques are known, so the novelty is an engineering one.

**Why this architecture? What happens if a component fails?**

Push through Realtime instead of polling: a median of 0.90 s against 16.57 s. No network: actions wait in the IndexedDB queue. No server: retries with growing delay. No forecast: the cached one is shown with its date and never as green. Phones switched off: the server runs the escalation.

**Why WebSocket and not only REST?**

REST through PostgREST is used for writing and reading. WebSocket through Realtime lets the server push changes to the group without polling. That is what gave the 18-times speed-up.

**Where is AI or machine learning?**

We did not train a model and we do not claim one. The intelligent part is transparent decision support: the risk index and weighted voting. The assistant based on a large language model is optional; without a key it works on rules. The reason is that there is no labelled incident data.

**How is data security ensured?**

TLS (HTTPS and WSS) against interception; a JWT proves who sent a request; row-level security makes the database itself refuse to give positions and medical data to outsiders; secrets live only in Edge Functions; rate limits are 5 reports per 10 minutes and 4 SOS per 5 minutes; positions are shared only during a hike.

**How did you verify that the system works?**

29 of 32 acceptance scenarios, SQL tests of escalation and moderation, 7 measurements with 30 repetitions each on the production server, and 5 Lighthouse runs.

**Where does the 5-second threshold come from?**

It is an engineering acceptance threshold from the SRS: in 5 seconds a hiker at 4 km/h covers about 5.6 m, so the group learns about a hazard while it is still nearby. Measurements showed a 95th percentile of about 1 second.

**What has not been verified?**

A field test with phones in the mountains, push on real devices (R-15), e-mail to an external mailbox (R-01), proofreading of the Kazakh text (R-12) and a usability study with hikers. All of these are planned before the final defence.

**How does the risk index work? Is it a probability?**

No, it is not a probability. R = 0.32 Weather + 0.28 Hazards + 0.16 Difficulty + 0.14 Readiness + 0.10 Daylight. The weights are expert weights and are not calibrated on statistics. It is deterministic: the same input always gives the same result.

**What did you do yourselves, and where did you use AI?**

The code was written by the AI agent GPT-6.3 Astra in Codex following our tasks, and the text draft was prepared with Claude; we used ready-made libraries and Supabase. Requirements, acceptance and checking of the results were done by the team. Everything is disclosed in the AI declaration.

**Why not a native app?**

PWA and Capacitor install without app stores on iOS and Android from one code base and work offline. Native development would mean two code bases and paid developer accounts.

**Explain the abbreviations**

PWA — Progressive Web App; RLS — Row-Level Security; RPC — Remote Procedure Call; JWT — JSON Web Token; SRS — Software Requirements Specification; TTL — time to live; VAPID — Voluntary Application Server Identification; PostGIS — the spatial extension of PostgreSQL; p95 — the 95th percentile; LLM — large language model; SPA — single-page application; API — application programming interface.
