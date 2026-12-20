# CONCLUSION

The project developed AlaTau, a mobile platform for the safety of mountain hikers near Almaty based on crowdsourcing and the coordination of tourist groups. The results for each objective are as follows.

1) Scientific sources and analogues were analysed (Sections 1.1–1.3). The analysis showed that existing applications cover social planning, location sharing, expert observation of hazards or registration, but do not combine time-limited crowdsourced hazards with live coordination of one group and escalation of a missed return time. All {doc.refs} references were checked for existence.
2) We specified {req.total} requirements with acceptance criteria (R-01 to R-16); and a three-tier architecture (client on the phone, static hosting, Supabase backend) was designed with explicit protocols, a system boundary, failure behaviour and a mapping of every requirement to a component (Sections 1.5–1.8).
3) The report lifecycle with type-specific lifetime and reputation-weighted voting, the live group map with the separation detector, check-ins, chat, the escalation of a missed return time, SOS with call and SMS fallback, the offline outbox and the offline demonstration mode were implemented and released as version {meta.version} for PWA and Android (Sections 2.4–2.9).
4) A transparent risk index with five components and fixed weights was designed and implemented; it is deterministic and its sensitivity to each component was quantified (Sections 1.7 and 2.12.5).
5) The platform was verified by automated tests and by seven measurements with repetitions and SQL checks of the hosted database (Sections 2.11–2.12). {req.conclusion_text} {tests.brief} T-31 confirmed that returning cancels queued alerts. No messages were sent to real recipients.

**Hypothesis.** {hypothesis.short}

**Practical use.** The site and the demonstration mode can be used for training and demonstration now. Use in real hikes requires the field test, the verification of tracks and first-aid texts with specialists and an approved data hosting arrangement; until then AlaTau must not be relied upon as the only means of navigation, calling for help or controlling a return.

**Work planned before the final defence:**

::table plan | Work planned before the final defence

# REFERENCES

::references

# APPENDIX A Traceability matrix

Table <<tab:trace>> links all {req.total} requirements to their components and tests. Of these, {req.met} are met, {req.partial} partially met (R-01 and R-12) and {req.not_verified} not verified (R-15).

::table trace | Traceability matrix of requirements

# APPENDIX B Test cases

{tests.brief} The SQL test for R-16 covers queue entries and cancellation only.

::table testcases | Acceptance test cases

# APPENDIX C Defect log

::table defects | Defect log

# APPENDIX D Screenshots

The screenshots show the English interface of version {meta.version} in the light theme on an iPhone-sized viewport.

::shotgrid

# APPENDIX E Code of key algorithms

The listings below are taken from the repository at commit {meta.commit} without changes.

::code src/trail/hazards.js:1-44 | Listing E.1 – Report lifetime, vote assessment and reputation (src/trail/hazards.js)

::code src/trail/separation.js:1-32 | Listing E.2 – Separation detector (src/trail/separation.js)

::code src/trail/risk.js:1-90 | Listing E.3 – Risk index, components and weights (src/trail/risk.js)

::code src/trail/outbox.js:18-67 | Listing E.4 – Offline outbox: enqueue and drain with back-off (src/trail/outbox.js, part)

# APPENDIX F Declaration on the use of AI tools

::table aidecl | Declaration on the use of AI tools

# APPENDIX G Readiness table and package inventory

The weighted estimate is {readiness.total_exact} %, rounded to {readiness.total} %. The eight section weights sum to 100 %.

::table readiness_full | Readiness of the work (section 6 Г of the guidelines)

::table inventory | Inventory of the pre-defence package
