# 1 THEORETICAL SECTION

This section analyses the safety problem of mountain hiking near Almaty, reviews scientific sources and existing applications, states the requirements to the platform and describes the models and the architecture on which the implementation in Section 2 is based.

## 1.1 Review of Scientific Sources

Sources were searched in ScienceDirect, SpringerLink, MDPI, Google Scholar and Crossref with combinations of the keywords ("hiking" OR "mountain tourism" OR "backcountry") AND ("safety" OR "risk" OR "trail difficulty") and ("crowdsourcing" OR "volunteered geographic information" OR "mobile crowdsensing") AND ("hazard" OR "disaster" OR "mobile app"). Inclusion criteria were a peer-reviewed publication, preferably from 2019 or later, a verifiable DOI or publisher page and relevance to at least one of three themes: route-risk information, group safety and crowdsourced hazard data. One foundational work on volunteered geographic information [@goodchild] was kept deliberately. Product documentation, standards, official statistics and technical documentation are used as supporting sources. Every reference in the list was checked: the DOI metadata against Crossref and every URL by an HTTP request or, where the site blocks automated requests, manually in a browser (Appendix G, file sources_check.md).

**Route-risk information.** Calbimonte et al. [@calbimonte] built a platform in which volunteers record difficult trail segments that experts later validate; the data are used to filter trails by effort, technique and risk. Krevs et al. [@krevs] show that a GIS-based categorisation of mountain trails in Slovenia is more consistent than the official categories and highlights potentially dangerous segments. Both works justify presenting structured risk attributes of routes, but neither studies how groups use this information or how community reports should be verified in real time. Studies of walking speed from crowdsourced GPS traces show a wide spread of travel times on the same slope [@campbell], and suggested hiking times often deviate from actual times [@vecchiato]; therefore a route duration can only be an estimate, and the control return time has to be set explicitly by the group.

**Group monitoring and hiker safety systems.** García et al. [@gvidi] present GVIDI, a hardware and software system with wearables, cloud and augmented-reality components for real-time monitoring of hiker groups, showing that group-level information is a safety task in itself. Lim and Hamid Ali [@lim] implemented an Android application that sends a hiker's coordinates and an alert to volunteer teams. Hendrikx et al. [@hendrikx] combined smartphone GPS tracks with surveys and found that exposure to hazardous terrain depends on experience and group factors. These studies motivate group functions and the consideration of experience, but rely on continuous tracking or dedicated hardware.

**Warnings and human response.** Kortenkamp et al. [@kortenkamp] demonstrated experimentally that the framing of warning messages and self-exempting beliefs change risky hiking decisions, so the presence of a warning does not guarantee a safe reaction. Dallo and Marti [@dallo] found in participatory workshops that users value multi-hazard information combined with interactive features and that trust and clarity are decisive. Lai et al. [@lai] show that the way slope information is presented on a hiking map affects risk perception. For this project it follows that a hazard report needs clear wording, a visible verification status and an age.

**Crowdsourced hazard data and its quality.** Goodchild [@goodchild] introduced the idea of citizens as sensors producing volunteered geographic information. Cicek and Kantarci [@cicek] reviewed studies on mobile crowdsensing in disaster management and identified data trustworthiness and real-world validation as open issues. Sukhwani and Shaw [@sukhwani] showed for disaster applications in India that the availability of an application does not guarantee community participation. Esparza et al. [@esparza] found spatial and demographic imbalance in crowdsourced flood reports and warned that the absence of reports must not be interpreted as safety. Quality studies of OpenStreetMap [@barron] and the reconstruction of trail networks from hiking traces [@bleton] confirm that volunteered geodata vary in completeness and accuracy. Together these works justify the elements of the AlaTau design: a lifetime for every report, confirmation by independent users weighted by reputation, the label "unconfirmed" and the rule that "no reports" is displayed differently from "safe".

**Digital outdoor platforms.** Zink et al. [@zink] show that user-generated data of outdoor platforms can support visitor management in protected areas, and Schwietering et al. [@schwietering] document how planning and navigation of outdoor activities have moved to digital tools. Mobile applications are therefore an appropriate channel for safety information.

Table <<tab:lit>> compares the analysed studies by method, context and limitation relative to the aim of this project.

::table lit | Comparison of approaches in the analysed studies

## 1.2 Analysis of Existing Systems

Four applications were selected as analogues: two consumer hiking applications, a national crowdsourcing system for natural hazards and a Kazakh registration system for tourists. The local official service Almaty Hike is included for context.

**FriendHike** [@friendhike] is a social application for finding hiking partners and planning group hikes. Its site lists routes in Kazakhstan, including BAO and Furmanov Peak, with length, elevation gain and weather, a 3D preview of routes and recording and sharing of a hike. Hazard reporting, an SOS function and control of a return time are not described on the product page.

**AllTrails** [@alltrails] is a large route catalogue. Its Live Share function, available to AllTrails Plus and Peak members, shares the planned route, the real-time location and an estimated end time with chosen contacts through a link. Live Share is one-to-many sharing; there is no group map, no separation warning and no crowdsourced hazard lifecycle.

**Varsom RegObs** [@regobs] is operated by the Norwegian Water Resources and Energy Directorate. Observers register snow, ice, water and landslide observations in a mobile application; the data feed the national warning services and are available through an API. It is the closest analogue for crowdsourcing, but it is a national expert-oriented observation system without group coordination or SOS.

**eQonaq** [@eqonaq] is a Kazakh information system in which hotels and hosts register foreign tourists; it supports migration control and analysis of tourist flows. It is relevant as an existing state digital tool in tourism, but it does not address safety on the trail.

**Almaty Hike** [@almaty_hike] is a web service launched in Almaty in October 2026 for registering a planned hike in the mountains before departure. It complements AlaTau: registration informs the rescue service, while AlaTau supports the group during the hike. AlaTau does not replace official registration and the return check-in in AlaTau does not close a registration in Almaty Hike.

Table <<tab:analogues>> summarises the documented capabilities.

::table analogues | Documented capabilities of analogues and AlaTau

## 1.3 Relevance, Novelty and Problem Statement

The sources show three established directions: structured route difficulty and risk information, monitoring of hiker groups with dedicated hardware or continuous tracking, and crowdsourced observations of natural hazards with quality control. The analysed applications cover parts of this space: social planning (FriendHike), one-to-many location sharing (AllTrails), expert-oriented observation (Varsom RegObs) and registration (eQonaq, Almaty Hike). None of them combines, for one group on one route, time-limited crowdsourced hazards with confirmation, live group coordination with automatic warnings, escalation of a missed return time and an SOS that works without mobile data.

The novelty of the project is therefore the integration of these functions in one offline-capable mobile platform for the Ile-Alatau, together with a transparent risk index whose inputs include the crowdsourced reports. The claim is limited to the engineering integration and its measured delivery properties; the effect of the platform on hikers' decisions and on incidents is outside the evidence of this work.

## 1.4 Technologies and Methods Applied

The theory needed for the platform comes from five areas, and only the parts that are actually used are described here.

**Real-time delivery.** A client can learn about new data either by polling, i.e. asking the server repeatedly at a fixed interval, or by push, when the server sends a change as soon as it happens over a persistent connection. AlaTau uses push: Supabase Realtime reads the change stream of PostgreSQL and sends change events over a WebSocket connection, a full-duplex protocol over TLS [@rfc6455; @supabase_realtime]. Polling every 30 s is used only as the baseline of the measurements.

**Spatial data.** Hazard reports, positions and tracks are points and lines on the Earth. PostgreSQL with the PostGIS extension stores them as geography values and answers questions such as "reports within 300 m of the route" or "points closer than 60 m" with spatial indexes [@postgis].

**Offline-first clients.** A Progressive Web App is a web application that can be installed and started without network: a service worker caches the application shell, and IndexedDB stores data in the browser [@workbox]. Actions created offline are kept in an outbox and sent later; a client-generated UUID makes a repeated send idempotent, so a lost acknowledgement cannot create a duplicate.

**Access control.** Authentication issues a signed JSON Web Token after an e-mail one-time code; authorisation is decided in the database by row-level security policies that compare the identity in the token with the owner or the group of every row [@supabase_rls]. Web Push with VAPID keys delivers notifications to subscribed devices [@rfc8030; @rfc8292].

**Rule-based scoring instead of a trained model.** The risk index and the report lifecycle are deterministic formulas (Section 1.7). A machine-learning model would need labelled incident data for the Ile-Alatau, which do not exist; a transparent formula can be explained, tested and computed offline on the phone.

**Problem statement.** On this basis the project develops a mobile platform that (1) collects time-limited, reputation-weighted hazard reports, (2) coordinates one hiking group in real time with separation warnings and escalation of a missed return time, (3) sends an SOS that also works without mobile data and (4) keeps working offline, and verifies the delivery times and offline behaviour by repeated measurements (Section 2.12).

## 1.5 Software Requirements Specification

This subsection specifies the requirements to the platform; Subsection 1.8 describes the architecture that implements them. The requirements follow the separation of stakeholder needs, functional requirements and measurable quality attributes described in ISO/IEC/IEEE 29148 [@iso29148]; quality characteristics use ISO/IEC 25010 as a reference [@iso25010].

The platform serves four roles. A **hiker** views the map, routes, hazards and the risk index, submits and votes on hazard reports and joins groups. A **group leader** additionally creates a hike, sets the route, start time, control return time, separation threshold and escalation buffer, and invites members. A **moderator** reviews reports, hides false ones and publishes official warnings. An **emergency contact** is a person nominated by a hiker who receives escalation messages after accepting an invitation. The rescue service is outside the system: the application opens a call to 112 or an SMS draft, but never sends anything to the rescue service automatically. Official route registration (Almaty Hike) is also outside the system.

Out of scope are turn-by-turn navigation, certified avalanche forecasting, automatic calls to rescue services and mesh networking between phones. The legacy marketplace (guides, equipment, transfers) remains in the application as a secondary section and is not part of the safety requirements.

The {req.total} requirements from R-01 to R-16 are listed in Table <<tab:srs>>. Every requirement has a priority (High or Medium), the implementing component and a measurable acceptance criterion. The table reproduces the specification kept in the repository (docs/SRS.md); the statuses after verification are given in Section 2.12 and Appendix A. The thresholds are engineering acceptance thresholds set for this release; they were not preregistered before the development.

The specification follows the structure recommended by ISO/IEC/IEEE 29148: purpose and scope, overall description (product perspective, functions, users, operating environment, constraints), specific requirements (functional, usability, performance, interfaces, database, security) and verification; the full document in Russian accompanies this note. Figure <<fig:context>> shows the system as one object and its interaction with people and external services, and Figure <<fig:usecase>> shows the functions available to each actor.

::figure ../build/diagrams/context.png | System context diagram | 16 | context

::figure ../build/diagrams/usecase.png | Use case diagram | 16 | usecase

::table srs | Software requirements and acceptance criteria

The thresholds for delivery time (R-05, R-06, R-08) were chosen so that a member of a group learns about a hazard, a separation or an SOS while still within a short walking distance: at 4 km/h a hiker covers about 5.6 m in 5 s. The baseline for comparison is polling the server every 30 s, which is a common simple implementation of a shared map and the behaviour of a group that refreshes a chat. The threshold for offline delivery (R-09) reflects the fact that a report lost in a queue is a silent failure. The Lighthouse thresholds (R-14) follow the "good" range of the Lighthouse scoring [@lighthouse].

## 1.6 System Responsibility Boundaries

To keep the development focused and the safety functions reliable, the responsibility of the platform is limited explicitly.

- **Within the system boundaries:** reception and validation of hazard reports with time, altitude and position; type-specific lifetime, reputation-weighted confirmation and moderation of reports; creation of a hike with a control return time and invitations; sharing of positions inside the group during an active hike; separation and off-track warnings; escalation of a missed return time to members and emergency contacts; SOS to the group with coordinates; the offline queue; the risk index and the seven-day comparison; the offline demonstration mode.
- **Outside the system boundaries:** AlaTau does not call the rescue service automatically, does not replace official route registration (Almaty Hike), does not provide turn-by-turn navigation or certified avalanche forecasts, does not guarantee delivery of a push message to a locked phone, and does not process payments; the legacy marketplace (guides, equipment, transfers) is a secondary section outside the safety requirements.

## 1.7 Crowdsourcing, Coordination and Risk Models

The platform relies on three small deterministic models that are implemented on the device and in PostgreSQL (Section 2). They are defined here so that every number shown to the user can be explained. The states of a hazard report and the events that change them are shown in Figure <<fig:state>>; the vote formula is given in Section 2.4.

::figure ../build/diagrams/state.png | State machine of a hazard report | 16 | state

The risk index is a deterministic score from 0 to 100 for a route on a date, computed on the device by the function risk in src/trail/risk.js:

::eq R = 0,32·W + 0,28·H + 0,16·D + 0,14·G + 0,10·L | risk

where W is weather, H crowdsourced hazards, D route difficulty, G group readiness and L daylight, each limited to 0…100. Weather and current hazards, the most variable factors, together receive 60 % of the weight. The weights are stored in one object and covered by unit tests.

**Weather.** For each of three points of the route (start, middle and top altitude) the hourly Open-Meteo forecast for the time of the hike is converted to

::eq W = min(100; max(100·[c ≥ 95]; 1,5·(g − 15); 2·(w − 10)) + 6·p + 12·s + 2·max(0; 5 − T) + 20·[z < h ∧ p > 0]) | weather

where c is the weather code (95 and above means a thunderstorm), g the wind gust and w the wind speed in km/h, p precipitation in mm, s snowfall in cm, T temperature in °C, z the freezing level and h the altitude of the point in metres. The worst of the three points is used.

**Hazards.** Active reports within 300 m of the route line, except positive ones (spring, shelter, network), are summed with weights for severity, age and reputation of the author:

::eq H = min(100; Σₖ sₖ · ρₖ · exp(−aₖ / TTLₖ) · (0,5 + τₖ / 100)) | hazards

where sₖ ∈ {8, 20, 45, 80} for severity 1…4, aₖ is the age of the report at the start of the hike, ρₖ = 0.35 for an unconfirmed remote report and 1 otherwise. Examples shown to guests are excluded.

**Difficulty, readiness and daylight.** D is 20, 55 or 90 for an easy, moderate or hard track. G averages over members 60 × (share of missing items of a five-item checklist) + 40 × (1 − experience/2); a single hiker adds 25 and a group of more than ten adds 10; an unknown group gives 75. L grows linearly from 0 when the planned end is two hours before sunset to 100 when the end coincides with sunset; a start before sunrise gives 100.

The level is red when R ≥ 65, when a thunderstorm is forecast or when a critical report lies on the route; yellow when R ≥ 35, when the group is unknown, daylight is insufficient or a high hazard is present; green otherwise. If the forecast or the report feed is missing, conservative values are substituted (W = 85, L = 100, H ≥ 70), the result is marked as preliminary and green is not allowed. The index is a transparent heuristic for comparing options and planning; the weights are not calibrated on incident statistics and the score is not a probability (docs/RISK_MODEL.md). The same function compares seven possible start days at 08:00 and highlights the lowest score among days with complete data and return before sunset.

::figure ../build/pair_risk_week.png | Risk index with its components (a) and comparison of seven start days (b) | 12.5 | shot-risk

## 1.8 System Architecture

AlaTau has three tiers: the client application on the user's phone, the static hosting on Vercel and the backend on Supabase, plus external services (Figure <<fig:arch>>). The system boundary includes the client, the hosting and the Supabase project; weather, map tiles, push services and the telephone network are external.

::figure ../build/architecture_rot.png | Architecture of the AlaTau platform: components, protocols, system boundary and requirements (separate file architecture.png) | 23.6 | arch | page

The client is a single React application. In a browser it runs as a Progressive Web App; for Android the same build is wrapped by Capacitor into an APK that adds background geolocation, local notifications and haptics. The application shell is cached by a service worker, so that it starts without network. User actions are written first to an outbox in IndexedDB and then sent to Supabase. The client subscribes to database changes through Supabase Realtime over a WebSocket [@supabase_realtime; @rfc6455] and receives new reports, positions, messages and SOS events of its group without polling. Domain logic that must work offline, namely the risk index, the separation detector and the report lifecycle helpers, runs on the device.

Supabase provides authentication with a one-time e-mail code, the Data API with remote procedure calls (RPC), PostgreSQL with the PostGIS extension for spatial queries [@postgis] and row-level security for every table [@supabase_rls], Realtime, private Storage for report photos, Edge Functions in Deno and a scheduled job (pg_cron). The job runs every minute: it expires reports, deletes old positions, escalates missed return times and calls the notify function that sends Web Push messages [@rfc8030; @rfc8292].

Table <<tab:components>> lists the components, their purpose, technology and location.

::table components | Components of the architecture

Table <<tab:links>> describes what is transmitted between the components and through which channel. All network traffic uses TLS. The browser holds only the public project URL and the anonymous key; access to data is decided by row-level security on the server using the identity in the user's JWT. Secrets (service key, VAPID private key, cron secret, optional language-model key) are stored only as Edge Function secrets.

::table links | Connections, protocols and transmitted data

A mountain safety application must assume that the network fails. The architecture therefore defines the behaviour of every component when a neighbour is unavailable (Table <<tab:failures>>). The main rule is that no action of the user is lost silently: it is either delivered, or kept in the outbox with a visible "waiting to send" state, or rejected with a reason. Emergency actions that do not depend on the platform (call 112, SMS with coordinates, coordinates on screen) are always available.

::table failures | Failure scenarios and designed behaviour

Every requirement is implemented by one or more components and verified by a test case or a measurement (Table <<tab:rmap>>). The test case identifiers refer to Appendix B, the measurements M-1…M-7 to Section 2.12.

::table rmap | Requirements, implementing components and verification

Figure <<fig:deploy>> shows where the components run and the trust boundaries, and Figure <<fig:er>> shows the core data model of the safety functions; the full list of tables and policies is in the migrations of the repository.

::figure ../../architecture/deployment.png | Deployment diagram and trust boundaries | 16 | deploy

::figure ../../architecture/er.png | Core data model (ER diagram) of the safety functions | 16 | er
