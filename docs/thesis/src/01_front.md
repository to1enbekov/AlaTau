# ABSTRACT

The project develops AlaTau, a mobile platform for the safety of hikers in the mountains near Almaty that combines crowdsourced hazard reports with the coordination of tourist groups. One React code base runs as an installable Progressive Web App and as an Android package; the backend is Supabase (PostgreSQL with PostGIS and row-level security, Realtime over WebSocket, Edge Functions, pg_cron).

Hikers mark hazards on a 3D map; reports have a type-specific lifetime and are confirmed by reputation-weighted votes. A leader creates a hike with a control return time; members share positions only during the hike, receive separation and off-track warnings, and a missed return time is escalated to members and emergency contacts. SOS sends coordinates to the group and offers a call to 112 and an SMS draft. A transparent risk index combines weather, hazards, difficulty, group readiness and daylight. Offline actions are queued and sent after reconnection.

Each measurement was repeated 30 times against the hosted backend. {m.M1.summary_en} {m.M4.summary_en} {hypothesis.verdict_en} Field tests on phones are planned. Readiness of the work is {readiness.total} %.

The note contains {doc.pages} pages, {doc.figures} figures, {doc.tables} tables, {doc.refs} references and {doc.appendices} appendices.

**Keywords:** mountain tourism, safety, crowdsourcing, group coordination, real-time, offline-first, risk index, Ile-Alatau.

# АННОТАЦИЯ

Разработана мобильная платформа AlaTau для безопасности горного туризма в окрестностях Алматы, объединяющая краудсорсинговые сообщения об опасностях и координацию туристических групп. Один код на React работает как устанавливаемое PWA и как Android-приложение; серверная часть — Supabase (PostgreSQL с PostGIS и политиками доступа к строкам, Realtime по WebSocket, Edge Functions, pg_cron).

Туристы отмечают опасности на 3D-карте; у отметок есть срок жизни по типу, их подтверждают голосами с весом репутации. Лидер создаёт поход с контрольным временем возвращения; участники передают координаты только во время похода, получают предупреждения об отставании и сходе с маршрута, а пропуск контрольного времени эскалируется участникам и экстренным контактам. SOS передаёт координаты группе и предлагает звонок 112 и черновик SMS. Прозрачный индекс риска учитывает погоду, опасности, сложность, готовность группы и световой день. Действия без сети ставятся в очередь и отправляются после восстановления связи.

Каждое измерение повторено 30 раз на рабочем сервере. {m.M1.summary_ru} {m.M4.summary_ru} {hypothesis.verdict_ru} Полевые испытания на телефонах запланированы. Готовность работы — {readiness.total} %.

Записка содержит {doc.pages} с., {doc.figures} рис., {doc.tables} табл., {doc.refs} источников и {doc.appendices} приложений.

**Ключевые слова:** горный туризм, безопасность, краудсорсинг, координация групп, реальное время, офлайн-режим, индекс риска, Иле-Алатау.

# АҢДАТПА

Алматы маңындағы тау туризмінің қауіпсіздігіне арналған AlaTau мобильді платформасы әзірленді. Ол қауіп туралы краудсорсингтік хабарламалар мен туристік топтарды үйлестіруді біріктіреді. React негізіндегі бір код орнатылатын PWA және Android қосымшасы ретінде жұмыс істейді; сервер бөлігі – Supabase (PostGIS және жол деңгейіндегі қолжетімділік саясаттары бар PostgreSQL, WebSocket арқылы Realtime, Edge Functions, pg_cron).

Туристер қауіпті 3D-картада белгілейді; белгінің түріне қарай жарамдылық мерзімі бар, оны беделмен өлшенген дауыстар растайды. Жетекші оралудың бақылау уақыты бар жорық құрады; қатысушылар координаттарын тек жорық кезінде береді, артта қалу және маршруттан шығу туралы ескерту алады, ал бақылау уақыты өтіп кетсе, хабар топ мүшелеріне және шұғыл байланыстарға жіберіледі. SOS координаттарды топқа жібереді және 112 нөміріне қоңырау мен SMS жобасын ұсынады. Ашық тәуекел индексі ауа райын, қауіптерді, күрделілікті, топтың дайындығын және жарық күнді ескереді. Желісіз әрекеттер кезекке қойылып, байланыс қалпына келгенде жіберіледі.

Әр өлшем жұмыс серверінде 30 рет қайталанды. {m.M1.summary_kz} {m.M4.summary_kz} {hypothesis.verdict_kz} Телефондармен далалық сынақ жоспарланған. Жұмыстың дайындығы – {readiness.total} %.

Жазба {doc.pages} беттен, {doc.figures} суреттен, {doc.tables} кестеден, {doc.refs} дереккөзден және {doc.appendices} қосымшадан тұрады.

**Түйін сөздер:** тау туризмі, қауіпсіздік, краудсорсинг, топты үйлестіру, нақты уақыт, желісіз режим, тәуекел индексі, Іле Алатауы.

::toc

# LIST OF ABBREVIATIONS

::abbr **API** – application programming interface

::abbr **APK** – Android application package

::abbr **CI** – confidence interval

::abbr **DEM** – digital elevation model

::abbr **DMS** – degrees, minutes, seconds (coordinate format)

::abbr **GPS** – Global Positioning System

::abbr **GPX** – GPS Exchange Format

::abbr **OSM** – OpenStreetMap

::abbr **OTP** – one-time password (e-mail code)

::abbr **p95** – 95th percentile of a sample

::abbr **PWA** – Progressive Web App

::abbr **RLS** – row-level security (PostgreSQL)

::abbr **RPC** – remote procedure call (PostgreSQL function exposed through the Data API)

::abbr **SOS** – distress signal sent by a user

::abbr **SRS** – software requirements specification

::abbr **TTL** – time to live (lifetime of a hazard report)

::abbr **UUID** – universally unique identifier

::abbr **VAPID** – Voluntary Application Server Identification for Web Push

::abbr **WebSocket** – full-duplex protocol used by Supabase Realtime
