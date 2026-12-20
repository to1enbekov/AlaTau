# Речь на предзащите — AlaTau

Регламент ≈ 10 минут (16 слайдов + запасные). Все числа взяты из facts.json. Распределение по докладчикам — предложение, команда может поменять.

## Слайд 1. Титульный слайд · 0:30 · Kanatbek Nurdos

Здравствуйте, уважаемые члены комиссии. Мы — команда группы IT2-2310. Тема нашего дипломного проекта — «Разработка мобильной платформы обеспечения безопасности горного туризма на основе краудсорсинга и координации туристических групп». Платформа называется AlaTau. Коротко: туристы отмечают опасности на общей карте, группа видит друг друга в реальном времени, а сигнал SOS доходит до группы примерно за секунду.

## Слайд 2. Цель и задачи · 0:40 · Kanatbek Nurdos

Цель работы — разработать и проверить мобильную платформу, которая объединяет сообщения туристов об опасностях, координацию группы в походе и SOS, работающий при слабой связи. Для этого мы решили шесть задач: проанализировали источники и аналоги, составили спецификацию из 16 требований с измеримыми порогами, спроектировали архитектуру, реализовали жизненный цикл отметок, координацию группы, SOS и офлайн-очередь, разработали прозрачный индекс риска и проверили систему тестами и повторными замерами.

## Слайд 3. Студенты в группе · 0:25 · Kanatbek Nurdos

Работа выполнена командой из четырёх человек. На слайде показано, кто за что отвечал: обзор литературы и методика, серверная часть и база данных, мобильный интерфейс, требования и тестирование. Требования, архитектуру и интеграционные проверки мы согласовывали вместе.

## Слайд 4. Актуальность · 1:00 · Tazhgaliyev Tair

Почему эта тема важна. По данным ДЧС, которые приводит Казинформ, в 2025 году в горах Алматы проведено 410 поисково-спасательных операций и спасено 617 человек. Иле-Алатауский национальный парк в 2025 году посетили около 945,9 тысячи человек. При этом свежий камнепад или размытая переправа известны только тем, кто их видел: предупреждения теряются в чатах. Лидер не видит, что участник отстал, а пропуск времени возвращения замечают поздно. В горах часто нет мобильного интернета. С октября 2026 года в Алматы работает регистрация походов Almaty Hike, но она сообщает спасателям о плане, а не помогает группе на тропе.

## Слайд 5. Объект, предмет, гипотеза · 0:25 · Tazhgaliyev Tair

Объект исследования — процесс обмена информацией о безопасности и координации туристических групп в горах. Предмет — программные методы краудсорсинга опасностей, координации группы в реальном времени и доставки без сети. Наша гипотеза измерима: доставка через Realtime с локальной очередью доводит отметку, позицию и SOS до группы не дольше чем за 5 секунд в 95 процентах случаев, минимум в пять раз быстрее опроса раз в 30 секунд, и доставляет не меньше 95 процентов отметок, созданных без сети.

## Слайд 6. Аналоги и новизна · 0:45 · Tazhgaliyev Tair

Мы сравнили AlaTau с аналогами. FriendHike помогает найти попутчиков и уже знает маршруты Алматы, но отметок об опасностях и SOS у него не описано. AllTrails Live Share отправляет вашу позицию контактам по ссылке — это не карта группы. Varsom RegObs в Норвегии — лучший пример сбора наблюдений об опасностях, но он не координирует группы. Наша новизна — сочетание для одной группы на одном маршруте: отметки со сроком жизни и взвешенными голосами, живая карта группы с предупреждениями, эскалация пропуска возвращения и SOS без интернета.

## Слайд 7. Роли и функции (use case) · 0:35 · Yeldossuly Suleimen

На диаграмме вариантов использования — пять ролей. Гость смотрит карту и индекс риска. Турист отмечает опасности, голосует, вступает в поход и отправляет SOS. Лидер создаёт поход с контрольным временем и приглашает участников. Модератор работает с тремя очередями отметок. Экстренный контакт получает сообщения эскалации.

## Слайд 8. Архитектура системы · 1:10 · Yeldossuly Suleimen

Это главный слайд — архитектура. Система трёхуровневая. На телефоне работает одно React-приложение: как устанавливаемое PWA на iOS и Android или как APK на Capacitor. На устройстве же работают логика безопасности — индекс риска и детектор отставания — и офлайн-слой: Service Worker и очередь в IndexedDB. Vercel только раздаёт статические файлы. В Supabase хранятся данные: PostgreSQL с PostGIS и политиками доступа на уровне строк; Realtime по WebSocket сразу отправляет изменения участникам группы; задание pg_cron каждую минуту отвечает за истечение отметок и эскалацию; Edge Functions отправляют Web Push и кэшируют прогноз. Внешние сервисы — карты, Open-Meteo, push-сервисы и мобильная сеть для 112 и SMS. Если сети нет, действия ждут в очереди, а звонок и SMS доступны всегда.

## Слайд 9. Ключевые алгоритмы · 0:55 · Yeldossuly Suleimen

Ключевые решения. Первое — push вместо опроса. Второе — прозрачные правила вместо обученной модели, потому что размеченных данных о происшествиях в Иле-Алатау нет. Отметка подтверждается, когда взвешенная по репутации сумма голосов достигает единицы, и закрывается при минус двух; у каждого типа свой срок жизни, от 3 часов для грозы до 720 часов для родника. Детектор отставания сравнивает расстояние до лидера с порогом и расстояние до трека со 150 метрами. Индекс риска — взвешенная сумма погоды, опасностей, сложности, готовности группы и светового дня. Эскалация идёт в два этапа: участникам и через 15 минут — экстренным контактам.

## Слайд 10. Результаты: доставка событий · 1:10 · Tajibayev Assylbek

Результаты. Каждое измерение мы повторили 30 раз на рабочем сервере с двумя аккаунтами. Через Realtime отметка доходила до второго участника в среднем — по медиане — за 0,90 секунды, p95 — 1,10 секунды. Те же отметки при опросе раз в 30 секунд — медиана 16,57 секунды, то есть Realtime быстрее в 18,4 раза. Позиции: p95 0,98 секунды, SOS — 1,04, отмена SOS — 0,97. Все 30 отметок, созданных без сети, доставлены после восстановления связи. Детектор отставания сработал 30 раз из 30 без ложных срабатываний. Почему важны 5 секунд: при скорости 4 километра в час турист за это время проходит около 5,6 метра — группа узнаёт об опасности, пока ещё рядом.

## Слайд 11. Результаты: приложение · 0:40 · Tajibayev Assylbek

Это настоящие экраны приложения: карта с отметками и 3D-рельефом, форма отметки, группа с предупреждением об отставании и экран SOS с координатами и кнопками звонка и SMS. Если позволит время, покажем один сценарий вживую: отметка с телефона появляется на ноутбуке без обновления страницы. Если связи нет, у нас есть видео и офлайн-демо.

## Слайд 12. Результаты: тестирование · 0:40 · Tajibayev Assylbek

Итоговая оценка качества. Пройдено 29 из 32 приёмочных сценариев; три не запускались, потому что нужны реальные телефоны, внешний почтовый ящик и носитель казахского языка. SQL-тест подтвердил эскалацию на уровне очереди уведомлений. Lighthouse на мобильном профиле дал производительность 89 и доступность 100. Исследования удобства с туристами пока не было — мы честно указываем это как ограничение.

## Слайд 13. Разработанные предложения · 0:30 · Kanatbek Nurdos

Наше решение состоит из четырёх блоков: краудсорсинг отметок с проверкой, координация группы в реальном времени, SOS и эскалация пропуска возвращения, офлайн-режим и индекс риска. Требования мы описали по стандарту ISO/IEC/IEEE 29148, а данные храним только синтетические, учитывая закон РК о персональных данных.

## Слайд 14. Ожидаемый эффект · 0:30 · Kanatbek Nurdos

Практический эффект: события безопасности доходят до группы в 18,4 раза быстрее, чем при опросе, медиана 0,90 секунды, и ни одна отметка без сети не потерялась. Платформа уже доступна как сайт, PWA и APK. Апробация в полевых условиях запланирована до итоговой защиты.

## Слайд 15. Выводы · 0:45 · Kanatbek Nurdos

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

**Slide 1** (0:30). Good morning. We are the team of group IT2-2310. Our diploma project is AlaTau, a mobile platform for mountain tourism safety based on crowdsourcing and tourist group coordination. Hikers mark hazards on a shared map, the group sees each other live, and an SOS reaches the group in about a second.

**Slide 2** (0:40). The aim is to develop and verify a platform that joins crowdsourced hazard reports, group coordination and an SOS that works with poor connectivity. We analysed sources and analogues, specified 16 measurable requirements, designed the architecture, implemented the report lifecycle, group coordination, SOS and the offline queue, designed a transparent risk index and verified the system with tests and repeated measurements.

**Slide 3** (0:25). Four students did the work: literature and methodology, backend and database, mobile interface, requirements and testing. Requirements, architecture and integration checks were agreed together.

**Slide 4** (1:00). In 2025 rescuers carried out 410 operations and rescued 617 people in the mountains of Almaty (Kazinform). Ile-Alatau National Park had about 945.9 thousand visitors in 2025. A fresh rockfall is known only to those who saw it, the leader does not see that a member fell behind, a missed return is noticed late, and many valleys have no mobile data. Almaty Hike registers plans; it does not help the group on the trail.

**Slide 5** (0:25). The object is the exchange of safety information and coordination of hiking groups; the subject is software methods of crowdsourcing, real-time coordination and offline delivery. Hypothesis: Realtime with a local outbox keeps p95 delivery of reports, positions and SOS within 5 s, at least five times faster than 30-s polling, and delivers at least 95 % of offline reports.

**Slide 6** (0:45). FriendHike finds partners and covers Almaty routes, but hazard reports and SOS are not described. AllTrails Live Share sends a location link, not a group map. Varsom RegObs collects hazard observations in Norway but does not coordinate groups. Our novelty is the combination for one group on one route.

**Slide 7** (0:35). Five actors: a guest views the map and risk; a hiker reports, votes, joins a hike and sends SOS; a leader creates a hike with a control time; a moderator works with three queues; an emergency contact receives escalation messages.

**Slide 8** (1:10). Three tiers. On the phone one React application runs as a PWA or an Android APK, with the risk index, the separation detector and the offline layer. Vercel serves static files. Supabase stores the data in PostgreSQL with PostGIS and row-level security; Realtime pushes changes over WebSocket; pg_cron runs expiry and escalation every minute; Edge Functions send Web Push and cache the forecast. Without network, actions wait in the outbox, and call and SMS always remain available.

**Slide 9** (0:55). Push instead of polling, and transparent rules instead of a trained model, because there is no labelled incident data. A report is confirmed at a weighted vote sum of one and closed at minus two; lifetimes range from 3 to 720 hours. The separation detector compares the distance to the leader with the threshold and to the track with 150 m. The risk index is a weighted sum of five components. Escalation has two stages.

**Slide 10** (1:10). Each measurement was repeated 30 times. Realtime delivered a report in a median of 0.90 s, p95 1.10 s; polling every 30 s needed 16.57 s, 18.4 times slower. Positions p95 0.98 s, SOS 1.04 s, cancellation 0.97 s. 30/30 offline reports were delivered. The separation detector fired 30 of 30 times with 0 false alarms. At 4 km/h a hiker walks about 5.6 m in 5 s.

**Slide 11** (0:40). These are real screens: the map with hazards and 3D relief, the report form, the group with a separation warning and the SOS screen. We can show one scenario live; a video and the offline demo are ready as backup.

**Slide 12** (0:40). 29 of 32 acceptance tests passed; three need physical phones, an external mailbox and a native Kazakh speaker. The SQL test confirmed the escalation queue. Lighthouse gave Performance 89 and Accessibility 100. A usability study with hikers has not been done yet.

**Slide 13** (0:30). The solution has four blocks: crowdsourced reports, real-time group coordination, SOS with escalation, offline mode with the risk index. Requirements follow ISO/IEC/IEEE 29148; only synthetic data are used.

**Slide 14** (0:30). Safety events reach the group 18.4 times faster than with polling, and no offline report was lost. The platform is available as a site, PWA and APK. Field approbation is planned before the final defence.

**Slide 15** (0:45). The hypothesis is confirmed in the lab. 13 of 16 requirements are met, 2 partially and 1 not verified. Readiness is 87 %. Next: field test on two phones, own SMTP, push on devices and a pilot with participants.

**Slide 16** (0:10). Thank you for your attention. We are ready for your questions.
