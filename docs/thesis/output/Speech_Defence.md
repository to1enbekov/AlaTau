# Речь на предзащите — AlaTau

Регламент ≈ 10 минут (16 слайдов + запасные). Все числа взяты из facts.json. Каждый рассказывает свою зону ответственности.

## Кто за что отвечает и как защищаемся

| Студент | Зона ответственности | Что сделано в этой зоне | Слайды | Отвечает на вопросы |
|---|---|---|---|---|
| Kanatbek Nurdos | Руководство, литература и методика | распределение работы; обзор литературы (48 проверенных источников) и анализ аналогов; методика измерений и план данных; сборка пояснительной записки, презентации и декларации об ИИ | 1, 2, 3, 4, 6, 16 | актуальность и новизна; аналоги; методика замеров (30 повторов, медиана, p95, доверительный интервал); использование ИИ; план до итоговой защиты |
| Yeldossuly Suleimen | Backend: база данных и интеграции | Supabase: 47 таблиц, 17 миграций, 87 политик RLS; RPC-функции отметок, голосов, модерации и походов; Realtime; pg_cron (срок жизни отметок и эскалация); 3 Edge Functions (guide, notify, weather) | 8, 9, 10 | архитектура и отказ компонентов; WebSocket и REST; безопасность (JWT, RLS, секреты, лимиты); формула голосов; эскалация; доставка за 0,90 с |
| Tajibayev Assylbek | Мобильный интерфейс и взаимодействие | React-приложение (SPA): карта MapLibre с 3D-рельефом, отметка об опасности, экран группы, SOS с координатами, маршруты и индекс риска; офлайн-очередь IndexedDB; PWA и APK (Capacitor); демо-режим | 11, 13, 14 | почему PWA, а не нативное приложение; работа без сети; детектор отставания на телефоне; доступность интерфейса; установка; живое демо |
| Tazhgaliyev Tair | Требования, тесты и инструменты исследования | спецификация из 16 требований (ISO/IEC/IEEE 29148) и матрица трассировки; 32 приёмочных сценария; журнал дефектов (всего 21); форма согласия и протокол полевого теста | 5, 7, 12, 15 | откуда порог 5 с; как проверяли; статусы требований; что не проверено и почему; индекс риска — не вероятность; ограничения |

- Кто открывает: Kanatbek Nurdos (слайды 1–4, 6), затем Tazhgaliyev Tair (5, 7), Yeldossuly Suleimen (8–10), Tajibayev Assylbek (11 и живое демо), Tair (12), Assylbek (13–14), Tair (15), Nurdos закрывает (16).
- На вопросы отвечает тот, чья это зона (таблица выше). Nurdos как руководитель распределяет вопросы: «На этот вопрос ответит …».
- Если отвечающий запнулся — коллега дополняет одной фразой, не перебивая. Не знаете — честно: «Это не проверено, это в плане до итоговой защиты».
- Код писал ИИ-агент по нашим заданиям — каждый должен уметь объяснить свою часть: что она делает, почему так и как проверена.

## Слайд 1. Титульный слайд · 0:30 · Kanatbek Nurdos

Здравствуйте, уважаемые члены комиссии. Мы — команда группы IT2-2310. Тема нашего дипломного проекта — «Разработка мобильной платформы обеспечения безопасности горного туризма на основе краудсорсинга и координации туристических групп». Платформа называется AlaTau. Коротко: туристы отмечают опасности на общей карте, группа видит друг друга в реальном времени, а сигнал SOS доходит до группы примерно за секунду.

## Слайд 2. Цель и задачи · 0:40 · Kanatbek Nurdos

Цель работы — разработать и проверить мобильную платформу, которая объединяет сообщения туристов об опасностях, координацию группы в походе и SOS, работающий при слабой связи. Для этого мы решили шесть задач: проанализировали источники и аналоги, составили спецификацию из 16 требований с измеримыми порогами, спроектировали архитектуру, реализовали жизненный цикл отметок, координацию группы, SOS и офлайн-очередь, разработали прозрачный индекс риска и проверили систему тестами и повторными замерами.

## Слайд 3. Студенты в группе · 0:25 · Kanatbek Nurdos

Работа выполнена командой из четырёх человек. На слайде показано, кто за что отвечал: обзор литературы и методика, серверная часть и база данных, мобильный интерфейс, требования и тестирование. Требования, архитектуру и интеграционные проверки мы согласовывали вместе.

## Слайд 4. Актуальность · 1:00 · Kanatbek Nurdos

Почему эта тема важна. По данным ДЧС, которые приводит Казинформ, в 2025 году в горах Алматы проведено 410 поисково-спасательных операций и спасено 617 человек. Иле-Алатауский национальный парк в 2025 году посетили около 945,9 тысячи человек. При этом свежий камнепад или размытая переправа известны только тем, кто их видел: предупреждения теряются в чатах. Лидер не видит, что участник отстал, а пропуск времени возвращения замечают поздно. В горах часто нет мобильного интернета. С октября 2026 года в Алматы работает регистрация походов Almaty Hike, но она сообщает спасателям о плане, а не помогает группе на тропе.

## Слайд 5. Объект, предмет, гипотеза · 0:25 · Tazhgaliyev Tair

Объект исследования — процесс обмена информацией о безопасности и координации туристических групп в горах. Предмет — программные методы краудсорсинга опасностей, координации группы в реальном времени и доставки без сети. Наша гипотеза измерима: доставка через Realtime с локальной очередью доводит отметку, позицию и SOS до группы не дольше чем за 5 секунд в 95 процентах случаев, минимум в пять раз быстрее опроса раз в 30 секунд, и доставляет не меньше 95 процентов отметок, созданных без сети.

## Слайд 6. Аналоги и новизна · 0:45 · Kanatbek Nurdos

Мы сравнили AlaTau с аналогами. FriendHike помогает найти попутчиков и уже знает маршруты Алматы, но отметок об опасностях и SOS у него не описано. AllTrails Live Share отправляет вашу позицию контактам по ссылке — это не карта группы. Varsom RegObs в Норвегии — лучший пример сбора наблюдений об опасностях, но он не координирует группы. Наша новизна — сочетание для одной группы на одном маршруте: отметки со сроком жизни и взвешенными голосами, живая карта группы с предупреждениями, эскалация пропуска возвращения и SOS без интернета.

## Слайд 7. Роли и функции (use case) · 0:35 · Tazhgaliyev Tair

На диаграмме вариантов использования — пять ролей. Гость смотрит карту и индекс риска. Турист отмечает опасности, голосует, вступает в поход и отправляет SOS. Лидер создаёт поход с контрольным временем и приглашает участников. Модератор работает с тремя очередями отметок. Экстренный контакт получает сообщения эскалации.

## Слайд 8. Архитектура системы · 1:10 · Yeldossuly Suleimen

Это главный слайд — архитектура. Система трёхуровневая. На телефоне работает одно React-приложение: как устанавливаемое PWA на iOS и Android или как APK на Capacitor. На устройстве же работают логика безопасности — индекс риска и детектор отставания — и офлайн-слой: Service Worker и очередь в IndexedDB. Vercel только раздаёт статические файлы. В Supabase хранятся данные: PostgreSQL с PostGIS и политиками доступа на уровне строк; Realtime по WebSocket сразу отправляет изменения участникам группы; задание pg_cron каждую минуту отвечает за истечение отметок и эскалацию; Edge Functions отправляют Web Push и кэшируют прогноз. Внешние сервисы — карты, Open-Meteo, push-сервисы и мобильная сеть для 112 и SMS. Если сети нет, действия ждут в очереди, а звонок и SMS доступны всегда.

## Слайд 9. Ключевые алгоритмы · 0:55 · Yeldossuly Suleimen

Ключевые решения. Первое — push вместо опроса. Второе — прозрачные правила вместо обученной модели, потому что размеченных данных о происшествиях в Иле-Алатау нет. Отметка подтверждается, когда взвешенная по репутации сумма голосов достигает единицы, и закрывается при минус двух; у каждого типа свой срок жизни, от 3 часов для грозы до 720 часов для родника. Детектор отставания сравнивает расстояние до лидера с порогом и расстояние до трека со 150 метрами. Индекс риска — взвешенная сумма погоды, опасностей, сложности, готовности группы и светового дня. Эскалация идёт в два этапа: участникам и через 15 минут — экстренным контактам.

## Слайд 10. Результаты: доставка событий · 1:10 · Yeldossuly Suleimen

Результаты. Каждое измерение мы повторили 30 раз на рабочем сервере с двумя аккаунтами. Через Realtime отметка доходила до второго участника в среднем — по медиане — за 0,90 секунды, p95 — 1,10 секунды. Те же отметки при опросе раз в 30 секунд — медиана 16,57 секунды, то есть Realtime быстрее в 18,4 раза. Позиции: p95 0,98 секунды, SOS — 1,04, отмена SOS — 0,97. Все 30 отметок, созданных без сети, доставлены после восстановления связи. Детектор отставания сработал 30 раз из 30 без ложных срабатываний. Почему важны 5 секунд: при скорости 4 километра в час турист за это время проходит около 5,6 метра — группа узнаёт об опасности, пока ещё рядом.

## Слайд 11. Результаты: приложение · 0:40 · Tajibayev Assylbek

Это настоящие экраны приложения: карта с отметками и 3D-рельефом, форма отметки, группа с предупреждением об отставании и экран SOS с координатами и кнопками звонка и SMS. Если позволит время, покажем один сценарий вживую: отметка с телефона появляется на ноутбуке без обновления страницы. Если связи нет, у нас есть видео и офлайн-демо.

## Слайд 12. Результаты: тестирование · 0:40 · Tazhgaliyev Tair

Итоговая оценка качества. Пройдено 29 из 32 приёмочных сценариев; три не запускались, потому что нужны реальные телефоны, внешний почтовый ящик и носитель казахского языка. SQL-тест подтвердил эскалацию на уровне очереди уведомлений. Lighthouse на мобильном профиле дал производительность 89 и доступность 100. Исследования удобства с туристами пока не было — мы честно указываем это как ограничение.

## Слайд 13. Разработанные предложения · 0:30 · Tajibayev Assylbek

Наше решение состоит из четырёх блоков: краудсорсинг отметок с проверкой, координация группы в реальном времени, SOS и эскалация пропуска возвращения, офлайн-режим и индекс риска. Требования мы описали по стандарту ISO/IEC/IEEE 29148, а данные храним только синтетические, учитывая закон РК о персональных данных.

## Слайд 14. Ожидаемый эффект · 0:30 · Tajibayev Assylbek

Практический эффект: события безопасности доходят до группы в 18,4 раза быстрее, чем при опросе, медиана 0,90 секунды, и ни одна отметка без сети не потерялась. Платформа уже доступна как сайт, PWA и APK. Апробация в полевых условиях запланирована до итоговой защиты.

## Слайд 15. Выводы · 0:45 · Tazhgaliyev Tair

Выводы. Гипотеза подтверждена в лабораторных условиях. Из 16 требований выполнено 13, частично — 2: вход по письму на внешний ящик и вычитка казахского текста, не проверено — 1: push на реальные телефоны. Готовность работы по методике — 87 процентов. До защиты мы проведём полевой тест на iPhone и Android, подключим свой почтовый сервер, проверим push и проведём пилот с участниками по согласию.

## Слайд 16. Благодарим за внимание · 0:10 · Kanatbek Nurdos

Спасибо за внимание. Мы готовы ответить на ваши вопросы.

# Демонстрация

1. До защиты: открыть сайт и офлайн-демо на ноутбуке, войти на телефоне и ноутбуке в один поход, проверить интернет; держать видео из папки demo открытым во второй вкладке.
2. Сценарий (1–2 минуты): на телефоне — «Отметка» → тип «Камнепад» → серьёзность → «Отправить».
3. На ноутбуке отметка появляется на карте без обновления страницы (≈ 1 с) — это и есть измерение M-1.
4. Если есть время: включить режим полёта на телефоне, создать отметку — она в очереди «ожидает отправки»; выключить режим полёта — отметка уходит.
5. Если интернет не работает: Профиль → «Демо» — офлайн-симуляция группы из 4 человек (отставание, камнепад, SOS) или видео.
6. SOS по-настоящему не отправлять и 112 не звонить — показать экран и объяснить.

# Вопросы комиссии — готовые ответы

**Почему эта тема, в чём актуальность?**

В 2025 году в горах Алматы 410 спасательных операций и 617 спасённых (Kazinform, 23.12.2025). Сведения об опасностях теряются в чатах, контроля группы на тропе нет.

**В чём новизна?**

В сочетании для одной группы на одном маршруте: отметки со сроком жизни и взвешенными голосами, живая карта группы с предупреждениями, эскалация пропуска возвращения и SOS без интернета. Отдельные технологии известны — новизна инженерная.

**Почему такая архитектура? Что если откажет компонент?**

Push через Realtime вместо опроса: медиана 0,90 с против 16,57 с. Нет сети — действия в очереди IndexedDB; нет сервера — повтор с нарастающей задержкой; нет прогноза — кэш с датой и без зелёного уровня; телефоны выключены — эскалацию делает сервер.

**Почему WebSocket, а не только REST?**

REST (PostgREST) — для записи и чтения; WebSocket (Realtime) — чтобы сервер сам отправлял изменения группе без опроса. Это и дало ускорение в 18 раз.

**Где у вас ИИ / машинное обучение?**

Модель мы не обучали и не выдаём за обученную. Интеллектуальная часть — прозрачная поддержка решений: индекс риска и взвешенное голосование. Ассистент на языковой модели (LLM — large language model) необязателен; без ключа работает на правилах. Причина — нет размеченных данных о происшествиях.

**Как обеспечена безопасность данных?**

TLS (HTTPS, WSS) против перехвата; JWT — кто отправил запрос; RLS — база сама не отдаёт позиции и медкарту посторонним; секреты только в Edge Functions; лимиты: 5 отметок за 10 минут, 4 SOS за 5 минут; позиции только во время похода.

**Как вы проверили, что система работает?**

29 из 32 приёмочных сценариев, SQL-тесты эскалации и модерации, 7 измерений по 30 повторов на рабочем сервере, Lighthouse 5 прогонов.

**Откуда порог 5 секунд? Не выдуман ли он?**

Это инженерный порог приёмки из SRS: за 5 с турист проходит около 5,6 м при 4 км/ч, группа узнаёт об опасности, пока рядом. Порог проверен измерениями: p95 около 1 с.

**Что не проверено?**

Полевой тест на телефонах в горах, push на реальные устройства (R-15), письмо на внешний ящик (R-01), вычитка казахского (R-12), исследование удобства с туристами. Всё это в плане до итоговой защиты.

**Как работает индекс риска? Это вероятность?**

Нет, это не вероятность. R = 0,32·Погода + 0,28·Опасности + 0,16·Сложность + 0,14·Готовность + 0,10·Световой день; веса — экспертные, не откалиброваны по статистике. Он детерминирован: одинаковый вход даёт одинаковый результат.

**Что сделано самостоятельно, где использовали ИИ?**

Код писал ИИ-агент GPT-6.3 Astra (Codex) по нашим заданиям, текст готовил Claude; готовые библиотеки и Supabase. Требования, приёмка, проверка результатов — команда. Всё раскрыто в декларации об ИИ.

**Почему не нативное приложение?**

PWA и Capacitor ставятся без магазинов на iOS и Android из одного кода и работают офлайн; нативная разработка — два кода и платные аккаунты.

**Расшифруйте сокращения**

PWA — Progressive Web App; RLS — Row-Level Security; RPC — Remote Procedure Call; JWT — JSON Web Token; SRS — Software Requirements Specification; TTL — time to live; VAPID — Voluntary Application Server Identification; PostGIS — пространственное расширение PostgreSQL; p95 — 95-й процентиль; LLM — large language model; SPA — single-page application; API — application programming interface.

# Speech in English (if the committee asks)

**Slide 1** (0:30). Good afternoon, dear members of the committee. We are the team of group IT2-2310. The topic of our diploma project is "Development of a Mobile Platform for Mountain Tourism Safety Based on Crowdsourcing and Tourist Group Coordination". The platform is called AlaTau. In short: hikers mark hazards on a shared map, the group sees each other in real time, and an SOS reaches the group in about one second.

**Slide 2** (0:40). The aim of the work is to develop and verify a mobile platform that brings together hazard reports from hikers, coordination of a group during a hike, and an SOS that works with poor connectivity. To reach this aim we solved six tasks. We analysed scientific sources and existing applications. We wrote a specification of 16 requirements with measurable thresholds. We designed the architecture. We implemented the report lifecycle, group coordination, SOS and the offline queue. We designed a transparent risk index. And finally, we verified the system with tests and repeated measurements.

**Slide 3** (0:25). The work was done by a team of four. The slide shows who was responsible for what: literature review and methodology, the backend and the database, the mobile interface, and requirements and testing. The requirements, the architecture and the integration checks we agreed on together.

**Slide 4** (1:00). Why does this topic matter? According to the Department of Emergency Situations, as reported by Kazinform, in 2025 rescuers carried out 410 search and rescue operations in the mountains of Almaty and rescued 617 people. Ile-Alatau National Park had about 945.9 thousand visitors in 2025. At the same time, a fresh rockfall or a washed-out river crossing is known only to the people who saw it: warnings get lost in chats. The leader does not see that a member has fallen behind, and a missed return time is noticed too late. Many valleys have no mobile internet at all. Since October 2026 Almaty has the Almaty Hike registration service, but it informs rescuers about the plan; it does not help the group on the trail.

**Slide 5** (0:25). The object of the research is the process of exchanging safety information and coordinating tourist groups in the mountains. The subject is software methods for crowdsourcing hazards, real-time group coordination and delivery without a network. Our hypothesis is measurable: delivery through Realtime with a local queue brings a report, a position and an SOS to the group within 5 seconds in 95 percent of cases, at least five times faster than polling every 30 seconds, and delivers at least 95 percent of reports created offline.

**Slide 6** (0:45). We compared AlaTau with existing applications. FriendHike helps to find hiking partners and already knows the Almaty routes, but hazard reports and SOS are not described. AllTrails Live Share sends your location to contacts through a link; it is not a group map. Varsom RegObs in Norway is the best example of collecting hazard observations, but it does not coordinate groups. Our novelty is the combination for one group on one route: reports with a lifetime and weighted votes, a live group map with warnings, escalation of a missed return time, and an SOS without internet.

**Slide 7** (0:35). The use case diagram shows five roles. A guest views the map and the risk index. A hiker reports hazards, votes, joins a hike and sends an SOS. A leader creates a hike with a control return time and invites members. A moderator works with three queues of reports. An emergency contact receives escalation messages.

**Slide 8** (1:10). This is the key slide: the architecture. The system has three tiers. On the phone runs one React application, either as an installable PWA on iOS and Android, or as an APK built with Capacitor. The safety logic also runs on the device: the risk index and the separation detector, together with the offline layer, which is a service worker and a queue in IndexedDB. Vercel only serves static files. Supabase stores the data: PostgreSQL with PostGIS and row-level security policies. Realtime sends changes to group members immediately over WebSocket. A pg_cron job runs every minute and handles report expiry and escalation. Edge Functions send Web Push and cache the weather forecast. External services are the map tiles, Open-Meteo, push services and the mobile network for 112 and SMS. If there is no network, actions wait in the queue, and the call and SMS are always available.

**Slide 9** (0:55). Our key decisions. First, push instead of polling. Second, transparent rules instead of a trained model, because there is no labelled incident data for Ile-Alatau. A report is confirmed when the reputation-weighted sum of votes reaches one, and it is closed at minus two. Each hazard type has its own lifetime, from 3 hours for a thunderstorm to 720 hours for a spring. The separation detector compares the distance to the leader with the threshold set by the leader, and the distance to the track with 150 metres. The risk index is a weighted sum of weather, hazards, route difficulty, group readiness and daylight. Escalation has two stages: first the group members, and 15 minutes later the emergency contacts.

**Slide 10** (1:10). Now the results. We repeated every measurement 30 times on the production server with two accounts. Through Realtime, a report reached the second member in a median time of 0.90 seconds, with a 95th percentile of 1.10 seconds. The same reports with polling every 30 seconds took a median of 16.57 seconds, so Realtime is 18.4 times faster. For positions the 95th percentile was 0.98 seconds, for SOS 1.04 seconds, and for cancelling an SOS 0.97 seconds. All 30 reports created offline were delivered after the connection came back. The separation detector fired 30 times out of 30, with 0 false alarms. Why do 5 seconds matter? At 4 kilometres per hour a hiker covers about 5.6 metres in that time, so the group learns about a hazard while it is still close.

**Slide 11** (0:40). These are the real screens of the application: the map with hazard reports and 3D relief, the report form, the group with a separation warning, and the SOS screen with coordinates and buttons to call and send an SMS. If time allows, we will show one scenario live: a report sent from a phone appears on the laptop without refreshing the page. If there is no connection, we have a video and the offline demo.

**Slide 12** (0:40). The final quality assessment. 29 of 32 acceptance scenarios passed. Three were not run, because they need real phones, an external mailbox and a native Kazakh speaker. An SQL test confirmed the escalation at the level of the notification queue. Lighthouse on the mobile profile gave Performance 89 and Accessibility 100. We have not yet done a usability study with hikers, and we state this openly as a limitation.

**Slide 13** (0:30). Our solution consists of four blocks: crowdsourced reports with verification, real-time group coordination, SOS with escalation of a missed return, and offline mode with the risk index. We wrote the requirements according to ISO/IEC/IEEE 29148, and we store only synthetic data, in line with the Law of Kazakhstan on personal data.

**Slide 14** (0:30). The practical effect: safety events reach the group 18.4 times faster than with polling, with a median of 0.90 seconds, and not a single offline report was lost. The platform is already available as a website, a PWA and an APK. Field approbation is planned before the final defence.

**Slide 15** (0:45). Conclusions. The hypothesis is confirmed under laboratory conditions. Of 16 requirements, 13 are met and 2 are partially met: sign-in by e-mail to an external mailbox and proofreading of the Kazakh text. 1 is not verified yet: push notifications on real phones. The readiness of the work according to the methodology is 87 percent. Before the final defence we will run a field test on iPhone and Android, connect our own mail server, check push notifications and run a pilot with participants who give their consent.

**Slide 16** (0:10). Thank you for your attention. We are ready to answer your questions.
