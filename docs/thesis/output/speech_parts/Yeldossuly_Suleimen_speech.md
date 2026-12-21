# Yeldossuly Suleimen — моя часть защиты

**Зона:** Backend: база данных и интеграции

**Что сделано в моей зоне:** Supabase: 47 таблиц, 17 миграций, 87 политик RLS; RPC-функции отметок, голосов, модерации и походов; Realtime; pg_cron (срок жизни отметок и эскалация); 3 Edge Functions (guide, notify, weather)

**Мои слайды:** 8, 9, 10 · **время:** ~3:15

## Текст (RU)

*Начинаю после: Тайр передаёт мне слово.*

### Слайд 8. Архитектура системы · 1:10

Это главный слайд — архитектура. Система трёхуровневая. На телефоне работает одно React-приложение: как устанавливаемое PWA на iOS и Android или как APK на Capacitor. На устройстве же работают логика безопасности — индекс риска и детектор отставания — и офлайн-слой: Service Worker и очередь в IndexedDB. Vercel только раздаёт статические файлы. В Supabase хранятся данные: PostgreSQL с PostGIS и политиками доступа на уровне строк; Realtime по WebSocket сразу отправляет изменения участникам группы; задание pg_cron каждую минуту отвечает за истечение отметок и эскалацию; Edge Functions отправляют Web Push и кэшируют прогноз. Внешние сервисы — карты, Open-Meteo, push-сервисы и мобильная сеть для 112 и SMS. Если сети нет, действия ждут в очереди, а звонок и SMS доступны всегда.

### Слайд 9. Ключевые алгоритмы · 0:55

Ключевые решения. Первое — push вместо опроса. Второе — прозрачные правила вместо обученной модели, потому что размеченных данных о происшествиях в Иле-Алатау нет. Отметка подтверждается, когда взвешенная по репутации сумма голосов достигает единицы, и закрывается при минус двух; у каждого типа свой срок жизни, от 3 часов для грозы до 720 часов для родника. Детектор отставания сравнивает расстояние до лидера с порогом и расстояние до трека со 150 метрами. Индекс риска — взвешенная сумма погоды, опасностей, сложности, готовности группы и светового дня. Эскалация идёт в два этапа: участникам и через 15 минут — экстренным контактам.

### Слайд 10. Результаты: доставка событий · 1:10

Результаты. Каждое измерение мы повторили 30 раз на рабочем сервере с двумя аккаунтами. Через Realtime отметка доходила до второго участника в среднем — по медиане — за 0,90 секунды, p95 — 1,10 секунды. Те же отметки при опросе раз в 30 секунд — медиана 16,57 секунды, то есть Realtime быстрее в 18,4 раза. Позиции: p95 0,98 секунды, SOS — 1,04, отмена SOS — 0,97. Все 30 отметок, созданных без сети, доставлены после восстановления связи. Детектор отставания сработал 30 раз из 30 без ложных срабатываний. Почему важны 5 секунд: при скорости 4 километра в час турист за это время проходит около 5,6 метра — группа узнаёт об опасности, пока ещё рядом.

*→ Передать слово: «Приложение покажет Асылбек» (Асылбек).*

## Text (EN)

*I start after Tair hands over to me.*

### Slide 8. System architecture · 1:10

This is the key slide: the architecture. The system has three tiers. On the phone runs one React application, either as an installable PWA on iOS and Android, or as an APK built with Capacitor. The safety logic also runs on the device: the risk index and the separation detector, together with the offline layer, which is a service worker and a queue in IndexedDB. Vercel only serves static files. Supabase stores the data: PostgreSQL with PostGIS and row-level security policies. Realtime sends changes to group members immediately over WebSocket. A pg_cron job runs every minute and handles report expiry and escalation. Edge Functions send Web Push and cache the weather forecast. External services are the map tiles, Open-Meteo, push services and the mobile network for 112 and SMS. If there is no network, actions wait in the queue, and the call and SMS are always available.

### Slide 9. Key algorithms · 0:55

Our key decisions. First, push instead of polling. Second, transparent rules instead of a trained model, because there is no labelled incident data for Ile-Alatau. A report is confirmed when the reputation-weighted sum of votes reaches one, and it is closed at minus two. Each hazard type has its own lifetime, from 3 hours for a thunderstorm to 720 hours for a spring. The separation detector compares the distance to the leader with the threshold set by the leader, and the distance to the track with 150 metres. The risk index is a weighted sum of weather, hazards, route difficulty, group readiness and daylight. Escalation has two stages: first the group members, and 15 minutes later the emergency contacts.

### Slide 10. Results: delivery of events · 1:10

Now the results. We repeated every measurement 30 times on the production server with two accounts. Through Realtime, a report reached the second member in a median time of 0.90 seconds, with a 95th percentile of 1.10 seconds. The same reports with polling every 30 seconds took a median of 16.57 seconds, so Realtime is 18.4 times faster. For positions the 95th percentile was 0.98 seconds, for SOS 1.04 seconds, and for cancelling an SOS 0.97 seconds. All 30 reports created offline were delivered after the connection came back. The separation detector fired 30 times out of 30, with 0 false alarms. Why do 5 seconds matter? At 4 kilometres per hour a hiker covers about 5.6 metres in that time, so the group learns about a hazard while it is still close.

*→ Hand over: "Assylbek will show the application" (Assylbek).*

## Мои вопросы комиссии (RU)

**Почему такая архитектура? Что если откажет компонент?**

Push через Realtime вместо опроса: медиана 0,90 с против 16,57 с. Нет сети — действия в очереди IndexedDB; нет сервера — повтор с нарастающей задержкой; нет прогноза — кэш с датой и без зелёного уровня; телефоны выключены — эскалацию делает сервер.

**Почему WebSocket, а не только REST?**

REST (PostgREST) — для записи и чтения; WebSocket (Realtime) — чтобы сервер сам отправлял изменения группе без опроса. Это и дало ускорение в 18 раз.

**Как обеспечена безопасность данных?**

TLS (HTTPS, WSS) против перехвата; JWT — кто отправил запрос; RLS — база сама не отдаёт позиции и медкарту посторонним; секреты только в Edge Functions; лимиты: 5 отметок за 10 минут, 4 SOS за 5 минут; позиции только во время похода.

## My committee questions (EN)

**Why this architecture? What happens if a component fails?**

Push through Realtime instead of polling: a median of 0.90 s against 16.57 s. No network: actions wait in the IndexedDB queue. No server: retries with growing delay. No forecast: the cached one is shown with its date and never as green. Phones switched off: the server runs the escalation.

**Why WebSocket and not only REST?**

REST through PostgREST is used for writing and reading. WebSocket through Realtime lets the server push changes to the group without polling. That is what gave the 18-times speed-up.

**How is data security ensured?**

TLS (HTTPS and WSS) against interception; a JWT proves who sent a request; row-level security makes the database itself refuse to give positions and medical data to outsiders; secrets live only in Edge Functions; rate limits are 5 reports per 10 minutes and 4 SOS per 5 minutes; positions are shared only during a hike.

*Подготовка: прочитать свой текст вслух 3 раза с таймером; уметь объяснить свою часть — что она делает, почему так и как проверена; на чужой вопрос не отвечать первым, а дополнять одной фразой.*
