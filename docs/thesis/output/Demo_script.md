# AlaTau – demo script for the pre-defence (2–3 minutes)

Release v1.3.0 · site https://alatau-diploma-nurdos.vercel.app · APK and checksum in `demo/` (SHA-256 `0be664da15a417b20a0c8776a28c1019566ca42e7b71fc08320185621bbdad4a`, same as the GitHub release).

## Before the session (the evening before and 15 minutes before)

1. On the laptop open the site in Chrome, switch the language to **EN**, open `/app` once so that the service worker caches the app (needed for the offline fallback).
2. On the phone install the PWA (iPhone: Safari → Share → Add to Home Screen) or the APK from `demo/AlaTau.apk`. Sign in with a **test account** (not a personal one) [TO BE FILLED BY THE TEAM: which account].
3. Sign in on the laptop with a second test account and join the same test hike from the phone (invitation link or QR code).
4. Keep `demo/demo.mp4` (63 s, offline demo mode) and `demo/crowdsourcing-live.mp4` (28 s, two live clients) open in a video player as backup.
5. Never dial 112 and never send the SOS SMS during the demo; use only the training SOS.

## Live demo (≈ 2.5 min)

| Time | Show | Say (one sentence) |
|---|---|---|
| 0:00–0:20 | Landing page `/` → 3D relief, three pillars | "AlaTau joins crowdsourced hazards, group coordination and SOS." |
| 0:20–0:50 | Laptop: `/app` map with hazards, open one report (status, age, votes) | "Every report has a lifetime and is confirmed by weighted votes." |
| 0:50–1:20 | **Phone:** Report → Rockfall → GPS → Send. **Laptop:** the marker appears in about a second without refresh | "This is R-05: median 0.90 s, 18× faster than polling." |
| 1:20–1:50 | Laptop: Profile → **Demo** → choose a faster speed → group of four; Dana falls behind → separation warning; rockfall confirmed; SOS and cancel | "The demo runs without internet – the fallback for the defence." |
| 1:50–2:30 | Routes → Furmanov Peak → risk index (components) → seven-day comparison | "The risk index is a transparent formula, not a probability." |
| 2:30–2:45 | SOS tab: hold 3 s (demo), coordinates DD/DMS, call 112 / SMS buttons (do not press) | "Call and SMS are always started by the user." |

## If there is no internet

- The laptop: open the cached site and press **Demo** – all seven steps run locally (`demo.mp4` shows the same).
- If the browser cache is empty: play `demo/demo.mp4`, then `demo/crowdsourcing-live.mp4` for the two-client Realtime proof.
- Screenshots of all key screens are in `demo/screenshots/` (English, light theme).

## If the phone does not connect

Skip the phone step and play `crowdsourcing-live.mp4` (two browser clients exchanging a report, a vote, positions and an SOS in real time).
