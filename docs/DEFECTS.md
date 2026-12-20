# Defect log

The issue date is the supplied manual review of v1.2.0. Commit references identify the implementation changes. An open or partial entry requires an external check. The workflow cannot guarantee service availability.

| ID | Date | Severity | Description | Cause | Resolution | Fix commit | Status |
|---|---|---|---|---|---|---|---|
| D-01 | 2026-12-20 | Critical | External signup email unavailable | Default mailer cannot deliver arbitrary addresses or accept custom templates | Owner SMTP needed | 82822fb | open |
| D-02 | 2026-12-20 | High | Expired redirect silently returns a guest | Only one query parameter handled | Parse query and hash, show translated recovery | 82822fb | fixed |
| D-03 | 2026-12-20 | High | Installed PWA loses browser login context | Only browser links were offered | Verify a six-digit code inside the app | 82822fb | partial, external inbox pending |
| D-04 | 2026-12-20 | Medium | Raw mail and connection errors | Unmapped Auth responses | Localized errors and 60-second resend cooldown | 82822fb | fixed in client |
| D-05 | 2026-12-20 | High | Guest report stalls on location | GPS requested before identity check | Authenticate first and enforce an 8-second timer | 82822fb | fixed |
| D-06 | 2026-12-20 | High | Distant observations rejected | RPC treated all origins beyond 500 m as invalid | Server flag, lower unverified weight and smaller reputation adjustment | 82822fb | fixed |
| D-07 | 2026-12-20 | Medium | Hint overlaps submission | Sticky button shared the scrolling content | Separate scroll area and safe-area footer | 06103e8 | fixed |
| D-08 | 2026-12-20 | Medium | Guest group lacks context | Only actions rendered without a group | Explain coordination, offer sign-in and demo | 82822fb | fixed |
| D-09 | 2026-12-20 | High | Landing conditions differ from route | Confirmed-only feed and premature risk estimate | Shared sync, current track, forecast loading and active feed | 82822fb / 06103e8 | fixed |
| D-10 | 2026-12-20 | Medium | Review includes active items | Single list mixed statuses | Disjoint queues and selected-route pin | 06103e8 | fixed |
| D-11 | 2026-12-20 | Medium | Map controls and labels collide | Fixed reserved strip and overlapping annotations | Full map, compact flag and exclusive placement hint | 06103e8 | fixed |
| D-12 | 2026-12-20 | Medium | Examples appear to count as risk | Missing explanatory note | Explicit exclusion from risk computation and UI label | 06103e8 | fixed |
| D-13 | 2026-12-20 | Medium | Forecast appears updated in the future | End of hike used as update timestamp | Separate cache timestamp and start time in Almaty | 06103e8 | fixed |
| D-14 | 2026-12-20 | Medium | Feed loses destination | Generic route links | Track and report query parameters | 06103e8 | fixed |
| D-15 | 2026-12-20 | Low | No sample hikes with hosted backend | Only local board supplied examples | Append four labeled read-only examples | 06103e8 | fixed |
| D-16 | 2026-12-20 | Medium | Mixed language in seeded data and mockups | Database strings bypassed the dictionary | Map seeded fields and render per-language previews | 06103e8 | fixed, linguistic review pending |
| D-17 | 2026-12-20 | Medium | Guide identity and ratings appear authentic | Generated avatars and unqualified mock ratings | Initials, no guide rating, fictional catalog notice | 06103e8 | fixed |
| D-18 | 2026-12-20 | Low | Challenge completion unverified | Self-reported button | Label tasks as practice | 06103e8 | disclosed |
| D-19 | 2026-12-20 | Low | FAQ cards waste vertical space | Summary and panel both added spacing | Single padding layer | 06103e8 | fixed |
| D-20 | 2026-12-20 | Medium | Large offline install | Precache included map and relief libraries | Load optional libraries on demand | 06103e8 | fixed |
| D-21 | 2026-12-20 | Low | Database may sleep during inactivity | No scheduled check | Daily read of one public type | 06103e8 | mitigated |
