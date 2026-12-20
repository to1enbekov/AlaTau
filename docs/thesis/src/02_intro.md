# INTRODUCTION

**Relevance.** The mountains of the Ile (Trans-Ili) Alatau rise directly south of Almaty, so the trails of Ile-Alatau National Park begin close to the city. According to the Department of Emergency Situations of Almaty, rescue units, the Ministry of Emergency Situations and volunteers carried out {context.rescue_ops} search-and-rescue operations in the mountains of Almaty in {context.rescue_year} and rescued {context.rescued} people, including {context.rescued_minors} minors; {context.injured} people were injured [@rescue_2025]. Ile-Alatau National Park reported that the number of its visitors reached {context.park_visits} in {context.park_visits_year} [@ile_alatau_visits]. The Ministry recommends checking the weather, planning the route and informing the rescue service before a hike [@mchs_mountains], and since October 2026 Almaty offers the Almaty Hike service for voluntary registration of a route [@almaty_hike]. Registration, however, does not tell a group what is happening on the trail now: a fresh rockfall, a washed-out crossing or an approaching storm is known only to the people who saw it.

**Problem.** Information that matters for safety is scattered. Warnings travel through personal chats, meeting points and return times are agreed verbally, and the position of a group member who has fallen behind is unknown to the leader. When nobody notices that a group has not returned, the alarm is raised late. Existing hiking applications either focus on routes and social features or on official registration, but do not join crowdsourced, time-limited hazard information with the coordination of a specific group (Section 1.2).

**Aim.** To develop and verify a mobile platform that improves the safety of mountain hikers near Almaty by combining crowdsourced hazard reports with real-time coordination of tourist groups and an SOS function that keeps working with poor connectivity.

**Objectives:**

1) to analyse scientific sources and existing applications and identify the research gap;
2) to specify {req.total} measurable requirements (R-01 to R-16), including escalation when a group misses its return deadline, and design the system architecture;
3) to implement the hazard report lifecycle with reputation, the group coordination functions (live map, separation detector, check-ins, control return time), SOS and the offline queue;
4) to design a transparent risk index for a route and date;
5) to verify the implementation with automated tests and repeated measurements against a baseline, and to assign an honest status to every requirement.

**Hypothesis.** Delivering safety events between the members of a group through push-based Realtime subscriptions, together with a local outbox, keeps the end-to-end delivery time of a hazard report, a member position and an SOS signal at or below 5 s for 95 % of events (p95 ≤ 5 s), which is at least five times faster than the baseline of polling every 30 s, and delivers at least 95 % of reports created without network after the connection is restored. The hypothesis is tested by measurements M-1…M-4 in Section 2.12.

**Object of research:** the process of exchanging safety information and coordinating tourist groups in mountain hiking. **Subject of research:** software methods of crowdsourced hazard reporting, real-time group coordination and offline delivery in a mobile platform.

**Research methods:** analysis of scientific sources and existing applications; requirements engineering according to ISO/IEC/IEEE 29148; software design with context, use case, activity, sequence, component, deployment, entity-relationship and state diagrams; implementation with automated unit, browser and SQL tests; repeated measurements against a baseline with descriptive statistics and bootstrap confidence intervals.

**Novelty.** In contrast to the analysed applications (Table <<tab:analogues>>), AlaTau combines in one product (1) crowdsourced hazard reports with a type-specific lifetime and reputation-weighted confirmation, (2) live coordination of a specific group with automatic separation and off-track warnings and escalation of a missed return time, and (3) a deterministic, documented risk index that uses these reports together with the weather forecast, route difficulty, group readiness and daylight. The novelty is that of an engineering combination for the Ile-Alatau context; the individual techniques are known.

**Practical significance.** The platform is deployed at {meta.site} and can be installed as a PWA on iOS and Android, or as an APK from the GitHub release {meta.release}. A demonstration mode simulates a hike of a group of four without network access, which makes the platform usable for training and for the defence. The source code, migrations, tests and measurement scripts are published in the repository {meta.repo}.

**Contribution of the authors.** The work was performed by a team of four students of group {meta.group}. The allocation recorded in the 30 % report was: {team.0.name} – {team.0.role}; {team.1.name} – {team.1.role}; {team.2.name} – {team.2.role}; {team.3.name} – {team.3.role}. [TO BE FILLED BY THE TEAM: confirm the final roles and the evidence of each contribution.] The use of AI assistants is disclosed in Appendix F.

**Verification scope.** The laboratory assessment covered {req.total} requirements. The team recorded {req.met} as met, {req.partial} as partially met (R-01 and R-12) and {req.not_verified} as not verified (R-15). {tests.brief}

**Structure.** The note consists of an introduction, two sections, a conclusion, a list of {doc.refs} references and {doc.appendices} appendices. Section 1 (theoretical) reviews sources and existing systems, states the requirements and describes the models and the architecture. Section 2 (practical) describes the environment, the implementation, the methodology and the results of testing and measurements.
