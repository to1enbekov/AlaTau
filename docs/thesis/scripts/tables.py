"""Table contents for the thesis (all numbers come from facts.json)."""


def build_tables(f):
    m, v = f['m'], f['versions']
    T = {}
    T['lit'] = {'header': ['Source', 'Method', 'Context', 'Limitation for this project'], 'widths': [3.2, 3.6, 3.4, 4.6], 'rows': [
        ['García et al. [@gvidi]', 'System development and demonstration', 'Hiker groups; wearables, AR', 'Dedicated hardware; no crowdsourced hazards'],
        ['Calbimonte et al. [@calbimonte]', 'GIS platform with expert-validated volunteer data', 'Hiking trails, Switzerland', 'Difficulty assessment; no group coordination'],
        ['Krevs et al. [@krevs]', 'GIS-based trail categorisation', 'Mountain areas, Slovenia', 'Classification only; no user reports'],
        ['Kortenkamp et al. [@kortenkamp]', 'Experiment with warning framings', 'Scenario-based decisions', 'Hypothetical responses'],
        ['Hendrikx et al. [@hendrikx]', 'GPS tracks and surveys', 'Backcountry, avalanche terrain', 'Continuous tracking; winter context'],
        ['Dallo, Marti [@dallo]', 'Participatory workshops', 'Multi-hazard app, Switzerland', 'No controlled comparison'],
        ['Cicek, Kantarci [@cicek]', 'Systematic review', 'Mobile crowdsensing in disasters', 'Broad disaster scope; little hiking evidence'],
        ['Sukhwani, Shaw [@sukhwani]', 'Comparative review of applications', 'Disaster apps, India', 'Outcomes for users not measured'],
        ['Esparza et al. [@esparza]', 'Analysis of spatial bias', 'Crowdsourced flood reports, USA', 'Urban floods; no hiking groups'],
        ['Zink et al. [@zink]', 'Spatial analysis of user tracks', 'Protected area, Germany', 'Rule compliance, not hazard alerts'],
        ['Lim, Hamid Ali [@lim]', 'Prototype development', 'Hikers, Malaysia', 'Individual SOS; no group functions'],
        ['Campbell et al. [@campbell]; Vecchiato et al. [@vecchiato]', 'Analysis of GPS traces; validation of hiking times', 'Travel time on trails', 'Estimates only; no coordination'],
    ]}
    T['analogues'] = {'header': ['Capability', 'FriendHike', 'AllTrails', 'Varsom RegObs', 'eQonaq', 'AlaTau'], 'widths': [3.2, 2.6, 2.6, 2.6, 2.3, 3.2], 'size': 11, 'rows': [
        ['Primary purpose', 'Hiking partners, group hikes, routes', 'Route catalogue, navigation', 'Observations of natural hazards for warning services', 'Registration of foreign tourists', 'Safety of hiking groups'],
        ['Crowdsourced hazard reports', 'Not documented', 'Not documented in Live Share', 'Yes: snow, ice, water, landslides', 'No', f"Yes: {len(f['code']['ttl'])} types with lifetime and weighted votes"],
        ['Live group coordination', 'Group hikes, partner search', 'One-to-many location link', 'No', 'No', 'Group map, separation and off-track warnings'],
        ['Return time control', 'Not documented', 'Estimated end time shared', 'No', 'No', 'Control time with two-stage escalation'],
        ['SOS without mobile data', 'Not documented', 'Not documented', 'No', 'No', 'Call 112 and SMS draft with coordinates'],
        ['Coverage of Ile-Alatau', 'Yes (e.g. BAO, Furmanov Peak)', 'Global catalogue', 'Norway', 'Kazakhstan (accommodation)', 'Tracks of the Ile-Alatau'],
    ]}
    T['techjust'] = {'header': ['Component', 'Technology', 'Justification'], 'widths': [2.8, 4.0, 9.2], 'size': 11, 'rows': [
        ['Frontend', f"React {v['react']}, React Router, Vite", 'Component approach and declarative UI; SPA routing without page reloads; code splitting keeps the first screen light (Lighthouse Performance ' + m['M7']['performance']['mean'] + ').'],
        ['Map', f"MapLibre GL {v['maplibre-gl']}", 'Open-source 3D map with terrain; free OpenFreeMap tiles and AWS elevation data, no usage key.'],
        ['Mobile delivery', f"PWA (vite-plugin-pwa), Capacitor {v['@capacitor/core']}", 'Installation without app stores on iOS and Android from one code base; Capacitor adds background GPS and local notifications on Android.'],
        ['Offline storage', f"IndexedDB (idb {v['idb']}), Workbox", 'Outbox and route packages survive restarts; the service worker opens the app without network.'],
        ['Backend', 'Supabase (PostgreSQL, PostgREST, Auth, Storage)', 'Relational and spatial data with row-level security next to the data; free tier for a pilot.'],
        ['Spatial queries', 'PostGIS', 'Distances to tracks, remote-report check (500 m), duplicate search (60 m) with spatial indexes.'],
        ['Real-time channel', 'Supabase Realtime (WebSocket)', f"Push of changes to the group without polling: median {m['M1']['median']} s vs {m['M1']['base_median']} s with 30-s polling."],
        ['Scheduled tasks and secrets', 'pg_cron, Edge Functions (Deno)', 'Expiry and escalation every minute even when phones are off; VAPID and other keys stay on the server.'],
        ['Notifications', 'Web Push (RFC 8030, VAPID), Android local notifications', 'Standard push delivery to installed PWAs and Android devices.'],
        ['Version control and CI', 'Git, GitHub, GitHub Actions', 'Collaborative development, lint, tests and builds on every push; releases with APK.'],
    ]}
    T['endpoints'] = {'header': ['Method', 'Endpoint', 'Purpose', 'Access'], 'widths': [1.6, 6.0, 5.6, 2.8], 'size': 10, 'rows': [
        ['POST', '/auth/v1/otp, /auth/v1/verify', 'Send and verify the six-digit e-mail code; returns JWT', 'public'],
        ['POST', '/rest/v1/rpc/report', 'Submit a hazard report (UUID, type, severity, point, GPS, time)', 'signed in'],
        ['POST', '/rest/v1/rpc/vote', 'Confirm or deny a report; returns the new status', 'signed in'],
        ['POST', '/rest/v1/rpc/moderate', 'Confirm or hide a report', 'moderator'],
        ['POST', '/rest/v1/rpc/reports_near, reports_along', 'Visible reports near a point or within 300 m of a track', 'public / RLS'],
        ['POST', '/rest/v1/rpc/start_hike, join_hike', 'Create a hike with invitation; join by token', 'signed in'],
        ['POST / PATCH', '/rest/v1/live_locations, sos_events, group_messages, checkins', 'Positions, SOS and its cancellation, chat, check-ins', 'group members (RLS)'],
        ['WSS', '/realtime/v1/websocket', 'Change events of reports, positions, messages and SOS', 'subscribed members'],
        ['POST', '/storage/v1/object/hazards/…', 'Upload a report photo to the private bucket', 'owner'],
        ['GET', '/functions/v1/weather?track=…', 'Hourly forecast for three altitudes (cached 1 h)', 'public'],
        ['GET / POST', '/functions/v1/notify', 'VAPID public key / deliver queued Web Push (cron secret)', 'public / scheduler'],
        ['POST', '/functions/v1/guide', 'Optional assistant; rule-based fallback without a key', 'signed in'],
    ]}
    T['quality'] = {'header': ['Criterion', 'Method', 'Result'], 'widths': [3.6, 5.0, 7.4], 'size': 11, 'rows': [
        ['Functionality', 'Acceptance test cases (unit, browser, SQL, live)', f['tests']['brief']],
        ['Delivery time of safety events', 'Measurement with 30 repetitions, two accounts, hosted backend', f"Report p95 {m['M1']['p95']} s, position p95 {m['M2']['p95']} s, SOS p95 {m['M3']['p95']} s; at 4 km/h a hiker covers about 5.6 m in 5 s"],
        ['Comparison with baseline', 'Same reports read by 30-s polling', f"Median {m['M1']['base_median']} s vs {m['M1']['median']} s ({m['M1']['ratio']}× faster)"],
        ['Reliability without network', 'Offline queue in Chromium, 30 trials', f"{m['M4']['delivered']} delivered after reconnection, p95 {m['M4']['p95']} s, no duplicates"],
        ['Separation warning', 'Simulated positions, 30 separations + 30 controls', f"{m['M5']['detected']}/{m['M5']['n']} detected, p95 {m['M5']['p95']} s, {m['M5']['false']} false warnings"],
        ['Escalation of a missed return', 'SQL test T-31 on the hosted database', 'Both stages queued once; return cancels pending alerts; no real messages sent'],
        ['Performance and accessibility', 'Lighthouse mobile, 5 runs', f"Performance {m['M7']['performance']['mean']}, Accessibility {m['M7']['accessibility']['mean']}, Best Practices {m['M7']['best_practices']['mean']}, SEO {m['M7']['seo']['mean']}"],
        ['Usability with target users', 'Not performed', 'No study with hikers yet; planned with consent before the final defence'],
    ]}
    T['srs'] = {'header': ['ID', 'Priority', 'Capability', 'Component', 'Acceptance criterion'], 'widths': [1.3, 2.0, 2.5, 3.1, 7.8], 'size': 11,
                'rows': [[r['id'], r['priority'], r['name'], r['component'].replace('trail_private.', 'trail_private.\n'), r['criterion']] for r in f['requirements']]}
    T['components'] = {'header': ['Component', 'Purpose', 'Technology', 'Runs on'], 'widths': [3.0, 5.6, 4.6, 2.8], 'size': 11, 'rows': [
        ['User interface', 'Map, group, SOS, routes, profile, moderation', f"React {v['react']}, React Router {v['react-router-dom']}, Tailwind CSS {v['tailwindcss']}, motion {v['motion']}, i18next {v['i18next']}", 'Phone (browser or APK)'],
        ['3D map', 'Relief, tracks, hazards, members', f"MapLibre GL {v['maplibre-gl']}, three.js {v['three']}", 'Phone'],
        ['Safety logic', 'Risk index, separation detector, report lifecycle helpers', 'JavaScript modules risk.js, separation.js, hazards.js', 'Phone'],
        ['Offline layer', 'App shell cache, outbox, route packages', f"Workbox via vite-plugin-pwa {v['vite-plugin-pwa']}, IndexedDB (idb {v['idb']})", 'Phone'],
        ['Native shell', 'Background GPS, local notifications, haptics', f"Capacitor {v['@capacitor/core']} (Android)", 'Android phone'],
        ['Hosting', 'Static files, CDN, SPA routing', f"Vercel (Hobby), build by Vite {v['vite']}", 'Cloud'],
        ['Auth', 'E-mail one-time code, JWT sessions', 'Supabase Auth', 'Cloud'],
        ['Data API and RPC', 'Queries and transactional functions', 'PostgREST, PL/pgSQL functions', 'Cloud'],
        ['Database', 'Reports, votes, groups, positions, SOS, contacts', 'PostgreSQL with PostGIS, RLS', 'Cloud'],
        ['Realtime', 'Push of database changes to subscribed members', 'Supabase Realtime (WebSocket)', 'Cloud'],
        ['Scheduler', 'Expiry, cleanup, escalation every minute', 'pg_cron', 'Cloud'],
        ['Edge Functions', 'Web Push delivery, weather proxy and cache, optional guide', f"Deno: {f['stats']['edge_function_names']}", 'Cloud'],
        ['Storage', 'Private photos of reports', 'Supabase Storage, signed URLs', 'Cloud'],
    ]}
    T['links'] = {'header': ['From → to', 'What is transmitted', 'Channel, protocol'], 'widths': [4.0, 7.0, 5.0], 'size': 11, 'rows': [
        ['Phone → Vercel', 'Application shell and assets (once, then cached)', 'HTTPS'],
        ['Phone → Supabase Auth', 'E-mail and one-time code; JWT returned', 'HTTPS (REST)'],
        ['Phone → Data API', 'Reports, votes, groups, positions, check-ins, messages, SOS', 'HTTPS (REST/RPC) with JWT'],
        ['Database → phones of the group', 'Change events of reports, positions, messages, SOS', 'WSS (Supabase Realtime)'],
        ['Phone → Storage', 'Compressed JPEG photos of reports', 'HTTPS, private bucket'],
        ['Phone → map providers', 'Vector and elevation tiles', 'HTTPS'],
        ['weather function → Open-Meteo', 'Hourly forecast for three altitudes, cached 1 h', 'HTTPS'],
        ['pg_cron → notify → push services', 'Escalation and SOS notifications', 'Web Push (HTTPS, VAPID)'],
        ['Phone → mobile network', 'Call to 112, SMS with coordinates (user action)', 'GSM voice / SMS'],
    ]}
    T['failures'] = {'header': ['Failure', 'Designed behaviour', 'Evidence'], 'widths': [3.6, 9.0, 3.4], 'size': 11, 'rows': [
        ['No mobile data', 'Actions stay in the outbox with a "waiting" state and are sent on reconnection; map and route from cache; SOS screen offers call and SMS', 'M-4, T-20, T-21, T-28'],
        ['No network at all', 'Coordinates (DD, DMS), first-aid cards and downloaded route remain available; the server still escalates a missed return time with the last known position', 'T-28; escalation queue: T-31'],
        ['Supabase unavailable', 'Retries with exponential back-off; permanently rejected actions are shown as failed; the app shell opens from the cache', 'T-21, T-28'],
        ['Open-Meteo unavailable', 'Dated cached forecast; conservative substitutes; no green verdict and no recommended day', 'T-24'],
        ['Push not permitted or not delivered', 'Events still arrive through Realtime while the app is open; call and SMS remain manual', 'R-15 not verified'],
        ['Phone switched off or app closed', 'Server-side escalation at control time + buffer; on Android a local reminder at the control time', 'R-16, T-31 (queue); delivery not measured'],
        ['Hosting unavailable', 'Installed PWA or APK starts from local files', 'T-28'],
        ['False alarm', 'Cancellation delivered through the same channel; unsent SOS removed from the queue', 'M-3, T-19, T-21'],
    ]}
    T['rmap'] = {'header': ['Requirement', 'Implementing component (Figure 2.1)', 'Verification'], 'widths': [5.0, 7.0, 4.0], 'size': 11,
                 'rows': [[f"{r['id']} {r['name']}", r['component'], r['tests'] + (f" ; {k.replace('M', 'M-')}" if (k := next((a for a, b in f['m_map'].items() if b == r['id']), None)) else '')] for r in f['requirements']]}
    ttl = f['code']['ttl']
    names = {'avalanche': 'Avalanche danger', 'rockfall': 'Rockfall', 'water': 'Mudflow or high water', 'ice': 'Ice', 'damage': 'Damaged trail or bridge', 'animals': 'Animals or dogs',
             'lost': 'Lost hiker', 'storm': 'Thunderstorm or fog', 'closed': 'Closed passage', 'spring': 'Spring (useful)', 'shelter': 'Shelter (useful)',
             'signal': 'Network available (useful)', 'offline': 'No network (useful)'}
    items = list(ttl.items())
    half = (len(items) + 1) // 2
    rows = []
    for i in range(half):
        a = items[i]; b = items[i + half] if i + half < len(items) else ('', '')
        rows.append([names.get(a[0], a[0]), str(a[1]), names.get(b[0], b[0]) if b[0] else '', str(b[1]) if b[0] else ''])
    T['ttl'] = {'header': ['Type', 'TTL, h', 'Type', 'TTL, h'], 'widths': [5.5, 2.0, 5.5, 2.0], 'align': 'lrlr', 'rows': rows}
    T['env'] = {'header': ['Item', 'Version or value'], 'widths': [6.0, 10.0], 'rows': [
        ['React / React Router / Vite', f"{v['react']} / {v['react-router-dom']} / {v['vite']}"],
        ['Supabase client (supabase-js)', v['@supabase/supabase-js']],
        ['MapLibre GL / three.js / @react-three/fiber', f"{v['maplibre-gl']} / {v['three']} / {v['@react-three/fiber']}"],
        ['i18next / idb / motion', f"{v['i18next']} / {v['idb']} / {v['motion']}"],
        ['vite-plugin-pwa (Workbox)', v['vite-plugin-pwa']],
        ['Capacitor (core / Android)', f"{v['@capacitor/core']} / {v['@capacitor/android']}"],
        ['Vitest / Playwright / Lighthouse / ESLint', f"{v['vitest']} / {v['@playwright/test']} / {v['lighthouse']} / {v['eslint']}"],
        ['Node.js used for builds and measurements', v['node']],
        ['Backend', 'Supabase Free: PostgreSQL with PostGIS, Auth, Realtime, Storage, Edge Functions (Deno), pg_cron; hosted region ap-south-1'],
        ['Hosting', 'Vercel Hobby'],
        ['Measurement host', 'One Windows computer in Almaty; both test clients on this host'],
        ['Browser profiles in end-to-end tests', 'iPhone 15 (WebKit) and Pixel 8 (Chromium) emulation'],
    ]}
    T['choice'] = {'header': ['Criterion', 'Native apps (Swift, Kotlin)', 'Telegram Mini App only', 'PWA + Capacitor (chosen)'], 'widths': [4.0, 4.0, 4.0, 4.0], 'size': 11, 'rows': [
        ['Installation without app stores', 'No (store review, fees)', 'Yes, inside Telegram', 'Yes (web page, APK)'],
        ['Work without network', 'Yes', 'Limited by the Telegram client', 'Yes (service worker, IndexedDB)'],
        ['Background GPS', 'Yes', 'No', 'Android: yes (Capacitor); iOS: foreground only'],
        ['One code base for iOS and Android', 'No', 'Yes', 'Yes'],
        ['Cost', 'Developer accounts', 'Free', 'Free'],
    ]} | {}
    T['choice2'] = {'header': ['Criterion', 'Firebase', 'Own server (Node + PostgreSQL)', 'Supabase (chosen)'], 'widths': [4.0, 4.0, 4.0, 4.0], 'size': 11, 'rows': [
        ['Relational and spatial queries', 'Document store, no PostGIS', 'Yes', 'Yes, PostgreSQL + PostGIS'],
        ['Real-time delivery', 'Yes', 'Must be built', 'Yes (Realtime)'],
        ['Access control next to data', 'Security rules', 'Must be built', 'Row-level security'],
        ['Scheduled jobs', 'Cloud Scheduler', 'Must be built', 'pg_cron'],
        ['Cost for a pilot', 'Free tier', 'Server rental', 'Free tier'],
    ]}
    tc = f['tests']['by_status']
    T['testsum'] = {'header': ['Requirement group', 'Test cases', 'Passed', 'Not run'], 'widths': [7.0, 3.0, 3.0, 3.0], 'align': 'lrrr', 'rows': []}
    groups = {}
    for t in f['testcases']:
        g = groups.setdefault(t['req'], [0, 0, 0])
        g[0] += 1; g[1] += t['status'] == 'pass'; g[2] += t['status'] != 'pass'
    for r in f['requirements']:
        g = groups.get(r['id'], [0, 0, 0])
        T['testsum']['rows'].append([f"{r['id']} {r['name']}", str(g[0]), str(g[1]), str(g[2])])
    T['testsum']['rows'].append(['**Total**', f"**{f['tests']['total']}**", f"**{f['tests']['passed']}**", f"**{f['tests']['total'] - f['tests']['passed']}**"])
    M = m
    T['measure'] = {'header': ['ID', 'What was measured (requirement)', 'n', 'Median, s', 'p95, s', 'Min–max, s', 'Threshold', 'Result'],
                    'widths': [1.1, 4.4, 1.0, 1.7, 1.5, 2.2, 2.4, 2.2], 'size': 10, 'align': 'llrrrrll', 'rows': [
        ['M-1', 'Report A → B via Realtime (R-05)', str(M['M1']['n']), M['M1']['median'], M['M1']['p95'], f"{M['M1']['min']}–{M['M1']['max']}", '≥ 95 % within 5 s', f"{M['M1']['share5']} within 5 s"],
        ['M-1b', 'Same reports, polling every 30 s (baseline)', str(M['M1']['base_n']), M['M1']['base_median'], M['M1']['base_p95'], f"{M['M1']['base_min']}–{M['M1']['base_max']}", 'Median above Realtime', f"Ratio {M['M1']['ratio']}"],
        ['M-2', 'Member position A → B (R-06)', str(M['M2']['n']), M['M2']['median'], M['M2']['p95'], f"{M['M2']['min']}–{M['M2']['max']}", '≥ 95 % within 5 s', f"{M['M2']['share5']} within 5 s"],
        ['M-3', 'SOS A → B (R-08)', str(M['M3']['n']), M['M3']['median'], M['M3']['p95'], f"{M['M3']['min']}–{M['M3']['max']}", '≥ 95 % within 5 s', f"{M['M3']['share5']} within 5 s"],
        ['M-3b', 'SOS cancellation A → B (R-08)', str(M['M3']['c_n']), M['M3']['c_median'], M['M3']['c_p95'], f"{M['M3']['c_min']}–{M['M3']['c_max']}", '≥ 95 % within 5 s', f"{M['M3']['c_share5']} within 5 s"],
        ['M-4', 'Offline report delivered after reconnection (R-09)', str(M['M4']['n']), M['M4']['median'], M['M4']['p95'], f"{M['M4']['min']}–{M['M4']['max']}", '≥ 29 of 30 within 5 s', f"{M['M4']['delivered']} delivered"],
        ['M-5', 'Separation warning (R-07)', str(M['M5']['n']), M['M5']['median'], M['M5']['p95'], f"{M['M5']['min']}–{M['M5']['max']}", '≥ 29 of 30 within 5 s; ≤ 1 false', f"{M['M5']['detected']}/{M['M5']['n']}; {M['M5']['false']} false"],
        ['M-6', 'Risk index computation, ms (R-10)', str(M['M6']['n']), M['M6']['median_ms'], M['M6']['p95_ms'], f"– {M['M6']['max_ms']}", 'Identical 30/30; p95 < 10 ms', f"{M['M6']['identical']}/{M['M6']['n']} identical"],
        ['M-7', 'Lighthouse mobile, 5 runs (R-14)', str(M['M7']['n']), '–', '–', '–', 'Perf. ≥ 85; others ≥ 90', f"{M['M7']['performance']['mean']} / {M['M7']['accessibility']['mean']} / {M['M7']['best_practices']['mean']} / {M['M7']['seo']['mean']}"],
    ]}
    T['status'] = {'header': ['ID', 'Capability', 'Observed result', 'Status'], 'widths': [1.3, 3.2, 9.0, 2.5], 'size': 11,
                   'rows': [[r['id'], r['name'], r['observed_thesis'], r['status']] for r in f['requirements']]}
    T['readiness'] = {'header': ['Section', 'Weight, %', 'Readiness, %', 'Contribution, %'], 'widths': [8.0, 2.4, 2.8, 3.3], 'align': 'lrrr',
                      'rows': [[s['name'], str(s['weight']), str(s['ready']), s['contrib']] for s in f['readiness']['sections']]
                      + [['**Total**', '**100**', '', f"**{f['readiness']['total_exact']}**"]]}
    T['readiness_full'] = {'header': ['Section', 'Weight, %', 'Ready, %', 'Contr., %', 'What is done / missing'], 'widths': [4.6, 1.6, 1.6, 1.6, 6.6], 'size': 11, 'align': 'lrrrl',
                           'rows': [[s['name'], str(s['weight']), str(s['ready']), s['contrib'], s['note']] for s in f['readiness']['sections']]
                           + [['**Total**', '**100**', '', f"**{f['readiness']['total_exact']}**", f"Rounded: {f['readiness']['total']} % (≥ 70 % required)"]]}
    T['plan'] = {'header': ['Work', 'Requirement / section', 'Deadline'], 'widths': [8.2, 3.3, 4.5], 'size': 12, 'rows': [
        ['Field test on an iPhone and an Android phone according to FIELD_TEST.md (GPS, background sharing, offline report, SOS SMS, battery)', 'R-06…R-09, Ch. 5', '[TO BE FILLED BY THE TEAM]'],
        ['Configure own SMTP and verify sign-in e-mail delivery to an external inbox and in an installed iOS PWA', 'R-01, D-01, D-03', '[TO BE FILLED BY THE TEAM]'],
        ['Verify Web Push delivery on two physical devices with locked screens', 'R-15', '[TO BE FILLED BY THE TEAM]'],
        ['Verify phone receipts after a missed return deadline; T-31 covered the queue only', 'R-15, R-16, Section 2.11', '[TO BE FILLED BY THE TEAM]'],
        ['Pilot study with participants after approval of consent and data storage', 'Sections 2.10, 2.13', '[TO BE FILLED BY THE TEAM]'],
        ['Native-speaker review of the Kazakh interface and expert review of first-aid texts', 'R-12, TO_VERIFY', '[TO BE FILLED BY THE TEAM]'],
        ['Plagiarism check, signatures, final formatting', 'Package', '[TO BE FILLED BY THE TEAM]'],
    ]}
    T['trace'] = {'header': ['ID', 'Component', 'Tests / measurement', 'Result', 'Status'], 'widths': [1.3, 3.4, 2.4, 6.6, 2.3], 'size': 10,
                  'rows': [[r['id'], r['component'].replace('trail_private.', 'trail_private.\n'), r['tests'] + (f"; {k.replace('M', 'M-')}" if (k := next((a for a, b in f['m_map'].items() if b == r['id']), None)) else ''), r['observed_thesis'], r['status']] for r in f['requirements']]}
    T['testcases'] = {'header': ['ID', 'Req.', 'Scenario', 'Expected', 'Actual', 'Status'], 'widths': [1.2, 1.3, 2.6, 4.4, 5.0, 1.5], 'size': 9,
                      'rows': [[t['id'], t['req'], t['scenario'], t['expected'], t['actual'], t['status']] for t in f['testcases']]}
    T['defects'] = {'header': ['ID', 'Severity', 'Description', 'Cause', 'Resolution', 'Commit', 'Status'], 'widths': [1.1, 1.6, 3.0, 3.2, 3.3, 1.6, 2.2], 'size': 9,
                    'rows': [[d['id'], d['severity'], d['description'], d['cause'], d['resolution'], d['commit'], d['status']] for d in f['defects']['list']]}
    T['aidecl'] = {'header': ['Item', 'Declaration'], 'widths': [4.0, 12.0], 'size': 11, 'rows': [
        ['Tools', 'Code agent GPT-6.3 Astra in OpenAI Codex (software, tests, measurement scripts, repository documents); AI assistant Claude (Anthropic) via Claude Code (draft text of this note, presentation, passport, worksheet, verification of references, formatting scripts).'],
        ['Code', 'The code of the application, migrations, automated tests and measurement scripts was written by the AI agent according to briefs of the team (stages 1–4, see docs/AI_USAGE.md).'],
        ['Text', 'The note was drafted by the AI assistant (Claude) from the team\'s earlier draft, the repository documents and the measured data and rebuilt on the IITU templates; Codex revised the acceptance results. The team must review each chapter.'],
        ['Sources', 'Every reference was checked automatically (Crossref, HTTP) and, where blocked, manually in a browser (sources_check.md). One DOI from the earlier draft did not resolve and was replaced by the publisher page; references not used in the text were removed.'],
        ['Numbers', 'All numbers come from CSV files of measurements, test results and the repository (facts.json); a script checks that the numbers in all documents match.'],
        ['What the team did', '[TO BE FILLED BY THE TEAM: topic and requirements, review and acceptance of each stage, manual testing of the site, decisions, verification of results.]'],
        ['Checked manually', '[TO BE FILLED BY THE TEAM: which numbers, tests and sources each author has checked personally.]'],
        ['Responsibility', 'The authors are responsible for the content. Signatures: [TO BE FILLED BY THE TEAM]'],
    ]}
    T['inventory'] = {'header': ['Material', 'File', 'Ready'], 'widths': [5.5, 8.0, 2.5], 'size': 11, 'rows': f['inventory']}
    return T
