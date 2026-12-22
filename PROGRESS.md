# Журнал AlaTau

## 0 · Аудит
Код и миграции изучены. Исходные ошибки линтера исправлены без отключения правил, служебные файлы исключены из индекса. Владелец подтвердил публикацию в публичном форке. upstream оставляем для чтения. Дальше фундамент и изолированная проверка БД. Доступ к исходному Supabase не подтверждён.

## 1 · Оболочка. Разделены лендинг и приложение, сохранены старые URL, восстановлены карточки услуг. Добавлены словарь, темы, PWA, CI. Карта и групповые экраны подключаются на следующих фазах.

## 2 · PostGIS. Изолированный PostgreSQL 17, 6 исходных миграций и новая схема. Транзакционный тест трёх пользователей проверил доступ к GPS и медкарте, два голоса и завершение. Треки вносятся отдельным сидом фазы 3. Для продакшена нужны проект и секреты.

## 3 · Карта. Три связанные линии OSM, реальные высоты, приближённая локальная схема и WebGL. PostGIS проверил валидность трёх геометрий. Полевая проверка остаётся обязательной.

## 4 · Отчёты. Геопроверка, TTL, репутация, фото без EXIF, ручная премодерация фото, подписанные URL, оповещения по маршруту. Политики Storage проверены на локальных таблицах с нужными полями, реальное хранилище не подключено.

## 5 · Группы. Приглашения по токену, команды и сообщения, точки, чеклист, GPS с явным согласием и адаптивным интервалом. Карточка для печати и шаринга отделена от официальной регистрации Almaty Hike. Доставка уведомлений на следующем этапе.

## 6 · SOS и профиль. Удержание, отмена, GPS, звонок и SMS, шесть памяток. Демо отключает внешние каналы. Подготовлены OTP, проверка подписи Telegram, согласие контактов, доставка через Edge. Deno check и транзакция в БД прошли. Нет сквозной проверки с ботом, почтой и VAPID.

## 7 · Оценка. Прогноз по трём высотам, профиль маршрута и индекс из пяти факторов с тестами. При неполных данных итог скрыт. Пороги экспериментальные.

## 8 · Ассистент. В режиме без ключа используется справочник и правила. Добавлена Edge Function с контекстом маршрута, лимитом, кэшем и подсказкой модератору. Фотографии требуют согласия. Deno check прошёл, сторонний провайдер не подключён.

## 9 · Офлайн. Workbox, пакеты DEM и треков, IndexedDB с разделением по аккаунту, повторы и ожидание клиента при Background Sync. Закрытая PWA не гарантирует отправку SOS. Демо изолировано.

## 10 · Лендинг. Интерактивный рельеф из 17 780 отсчётов высоты с картинкой из той же DEM, установка, QR, темы и выбор языка. Данные чужого Vercel-проекта не используются.

## 11 · Модерация. Ролевая панель с предупреждениями, аналитикой выборки и SOS. На карте группы показаны по маршрутам, без личных GPS-точек. Демонстрационные изменения локальны.

## 12 · Демонстрация. Минутный сценарий с четырьмя туристами, контролем скорости и паузой. Воспроизводится на локальной подложке. Групповой журнал показывает этапы, реальных обращений к службам нет.

## 13 · Android. Capacitor 8, явное включение GPS, локальные уведомления, вибрация, CI и отдельная подпись APK. Резервная копия ключа защищена Windows DPAPI вне репозитория. Ожидается проверка сборки GitHub и физического устройства.

## 13.1 · Исправления по проверке
В Actions исключена попытка установки устаревшего пакета tools. Тест с WebGL выявил вызов отсутствующего метода обёртки карты. Настройка terrain передаётся как свойство. Исправлен перехват касания кнопки закрытия панели.

Вторая проверка Android показала отсутствие sdkmanager в PATH. Подключена установка SDK с явным перечнем пакетов. Проверены экран подбора гида и привязка имён туристов к точкам.

## 14 · Проверка и полировка
Android собран и проверен apksigner после явного присваивания versionCode. Проверены мобильные потоки на WebKit и Chromium, включая возврат и восстановление локального похода. 41 состояние на каждую тему и 2 вида WebGL сохранены в docs/screenshots. Входы без ключей показывают только доступные гостю разделы. Отчёты Lighthouse и бюджет в docs/lighthouse. В изолированном PostgreSQL прошла проверка оповещения о разделении группы без дублей. Добавлены компас, GPX, обратная запись и сезонные напоминания. Отдельный проект Vercel Hobby создан. В доступной организации Supabase уже исчерпана квота двух активных бесплатных проектов. Действующие базы не менялись.

## 15 · Документация
README на трёх языках, SETUP с командами Supabase CLI 3.7.0 и Vercel, API, четыре диаграммы Mermaid, источники и ограничения, направления развития. Документация отделяет локальный показ от сервисов, требующих облака и согласия адресатов. Пояснительная записка не создавалась.

### 15.1 · Повторная проверка сохранения
При немедленном обновлении страницы в Linux Chromium изредка пропадал последний чек-ин. Теперь интерфейс показывает локальные изменения после подтверждения транзакции IndexedDB. Записи выполняются последовательно. Добавлен тест одновременных операций и отказа хранилища.

## 16 · Выпуск v1.0.0
Слияние diploma в новую main публичного форка to1enbekov/AlaTau. Исходный master и репозиторий Suleimen05 не меняются. Цели публикации — [Vercel Hobby](https://alatau-diploma-nurdos.vercel.app/) и [подписанная сборка](https://github.com/to1enbekov/AlaTau/releases/tag/v1.0.0). Контрольные результаты привязаны к коммиту в [GitHub Actions](https://github.com/to1enbekov/AlaTau/actions). Выпуск учебный, без удалённых аккаунтов и отправки тревог. Ограничения и условия подключения описаны в docs/SETUP.md и docs/TO_VERIFY.md.

## Этап 2 · P0
В гостевом режиме есть 15 подписанных примеров и переход в учебный поход. Примеры исключены из расчёта реального риска. Без ленты и при сбоях погоды видны допущения. Старые данные отображаются с датой и не выдаются за текущий прогноз. Демо модерации изолировано от прав и сети. В организации заняты два активных проекта Free, другие базы не затронуты.

## Этап 2 · P1
15 линий OSM с высотой Terrarium, единый каталог, оценка времени и сложности, иллюстрации, GPX и seed. Доступ к маршрутам и горные условия требуют очной проверки. Озёрный перевал указан отдельно без трека. Талгарский перевал не отождествляется с пиком.

## Этап 2 · P2
Даты, часы, интервалы и меры сведены к общим форматам ru-RU, kk-KZ и en-GB с Asia/Almaty. Координаты DD оставлены с точкой для передачи в навигатор. План по треку включает час запаса, учитывает закат SunCalc и при позднем открытии формы предлагает следующее утро. Горизонт за горами может быть закрыт раньше.

## Этап 2 · P3
Общие маркеры и группировка, переключатель наклона, линии каталога, мини-карта, карточки, прогресс, события, формы и профиль. Гостевые контакты и медкарта сохраняются в IndexedDB только после явного ввода. Демо-история изолирована. Лендинг показывает интерфейс, сценарий и ответы о работе без сети. Размер APK предварительный до подписи.

## Этап 2 · P4
В афише можно открыть набор, посмотреть опыт и репутацию и принять или отклонить заявку. Координаты публикуются только по согласию в активной группе. В гостевом режиме тренировочные заявки имитируются на устройстве. Завершённые походы публикует только лидер, по явному выбору. Добавлены семь оценок по дням, пролёт, экспорт записи и карточка 9:16 с фото. Русский, казахский и английский проверяются в основном сценарии.

Проверены реальные файлы экспорта с тестовыми точками GPS и картой MapLibre. Захват выполняется после отрисовки, высота камеры учитывает профиль линии. Кратковременный пропуск GPS не обрывает трек. Для встроенных карточек услуг, бронирования, заданий и продавца добавлено 278 переводов на казахский и английский. Внешние данные остаются на языке автора. Испытаны обе транзакционные проверки PostgreSQL и все 15 геометрий.

## Этап 2 · P5

Подготовлены протокол двух телефонов и автономное видео всех семи этапов. Проверены кадры и параметры H.264. Скорректированы версия APK, описание развёртывания 12 миграций, API и бюджет загрузки. На 19 декабря 2026 года обе активные базы заняты другими приложениями. Облако, доставка и полевые показатели не выдаются за проверенные. Подробности и иллюстрации собраны в [отчёте](docs/ETAP2_REPORT.md).

## v1.2.0 · A

Создан отдельный бесплатный проект в Мумбаи. Применено 14 миграций. Загружено 15 треков и 15 учебных примеров в отдельной таблице. Проверены RLS, приватный Storage, 12 таблиц Realtime и минутный планировщик. Настроены email-ссылки, PKCE для Android, Vercel и GitHub Actions. Реальный тест двух сессий и очистка данных пройдены. Инструкция в docs/LIVE.md. Встроенная почта Supabase ограничена командой проекта до подключения SMTP.

## v1.2.0 · B

Убраны прежние SDK, бот, ссылки и серверные привязки. История применённых миграций сохранена. Подписка Web Push запрашивает разрешение по нажатию. Android планирует напоминания и показывает полученные сигналы. На экране SOS можно выбрать получателя SMS. Физическую доставку и энергосбережение проверяют на устройствах.

## v1.2.0 · C

На вкладке iOS оставлены только шаги добавления на домашний экран. Разделены заставки одинаковой ширины с разными высотами и плотностью. Добавлены проверки манифеста, всех PNG, запуска без сети и обработчика Push. Реальный iPhone не подключён. См. docs/IPHONE.md.

## v1.2.0 · D

Введён weather с 60-минутным кэшем для координат и высоты, резервным снимком IndexedDB и ограниченным перечнем треков. Повтор запроса вернул cache с тем же временем и 216 значениями по каждой из трёх точек. Неполный прогноз исключает недельные рекомендации. Демо использует снимок Open-Meteo для пика Фурманова. Указан учебный режим.

Счётчик и список используют одну выборку. Примеры видны отдельно от расчёта риска. Демо начинается в 08:00 по Алматы, события соотносятся со временем похода. Контрольные точки показывают названия и прогресс. Карта получает подписи OpenFreeMap, учитывает панели, сохраняет подложку и поддерживает режим без WebGL. Обновлены реальные экраны в макетах на лендинге и оба видео.

Проверка на двух разных сессиях выполнена повторно после удаления старых каналов входа и уведомлений. Групповой SOS виден второму пользователю и исчезает после отмены. Набор данных очищен. Доставка через операторов, реальный GPS, установка на iPhone и поступление уведомлений при заблокированном экране остаются полевыми проверками.

## ETAP4 P0
Implemented localized email-code flow, 60 s cooldown, recovery for expired callbacks, guest guidance, shared feed and forecast logic, distance weighting and a server-side PostGIS check. Applied migration 20261220183354. Lint, 21 tests, production build and guest screenshots passed. The code screen uses a mocked send in guest-proof. Hosted OTP length changed to 6. Supabase refused email template changes until the owner enables custom SMTP. Instructions and HTML are in SETUP and supabase/templates.

## ETAP4 P1
Separated review, active and closed reports. Updated map layout, route and report links, forecast timestamps, sample hikes, localized titles and catalog data. Regenerated EN/KK/RU device previews. Added a daily public read workflow. Precache reduced from 5134.19 to 1220.03 KiB. Mobile Lighthouse Performance averaged 84.8 initially, then 89 after deferring the data client. Accessibility, Best Practices and SEO each reached 100. Lint, 21 unit tests, build, guest and UI captures passed. Native field tests remain outside the browser check.

## ETAP4 P2
Collected 30 hosted trials per event, a matched 30-second polling baseline, 30 separation/control pairs and 30 frozen risk evaluations. Final UI run verified live report confirmation, both positions, SOS and cancellation in two separate browsers. GPS timer now reserves half a second for UI scheduling. The stalled GPS prompt appeared at 7511 ms. There are 37 English thesis screen captures, five architecture views in PDF and PNG, four charts, 15 requirements and 30 acceptance cases. Lint, build and 21 unit tests passed. Browser suite passed 21 with one WebKit worker skip. The official scope and exceptions are in docs/ETAP4_REPORT.md. Physical notification delivery and external SMTP remain unverified.

## v1.3.0 acceptance revision

R-16 covers the scheduled return checks and queue cancellation. R-13 now follows a specific report through moderation and tests guest visibility with a readable control. The SQL tests ran in rolled-back Supabase transactions. R-12 remains partial until a native speaker has reviewed the Kazakh text. The evidence now separates the experiment limits from the method.

Current totals supersede the original P2 inventory. Of 16 requirements, 13 are met, R-01 and R-12 are partially met and R-15 is unverified. Of 32 acceptance cases, 29 passed. T-03, T-30 and T-32 remain open. Application code, deployed functions and database policies are unchanged.

## Email registration and sign-in after v1.3.0

Both email templates now contain one six-digit token and no link. The profile can accept an existing code after the user returns from their inbox. The account label comes from the signed-in session when no display name is available. It is never written to the public profile or group membership.

In an isolated local Supabase project with all 17 migrations, Mailpit received a registration code and a different sign-in code. Neither email contained a link. In Chromium at 390 × 844 the wrong code kept the user signed out. A valid code opened the same confirmed account after sign-out and reload. The two emails were local test messages only.

Hosted Auth rejected the two template updates with HTTP 400 (entitlement_required) while using the default sender. The project owner must connect custom SMTP before the templates can be applied. R-01 remains partially met and T-03 remains open until actual external delivery and installed iOS PWA sign-in are verified. See docs/SETUP.md.

## Walking route, 3D preview and report photos

The route card can open a foreground GPS view of the selected OSM track. The view shows the user's location, the remaining track distance and the distance back to the track when the user strays. It needs no account and sends no location to the server. Moving the interactive map pauses GPS following. The offline map still shows the track and any position within its bounds. Turn instructions and automatic rerouting are outside this change.

The recorded 3D flyover includes a walker following the route. On the reports screen, authors can see their own pending reviews. The public map still lists active reports only. Report photos are encoded as JPEG and stored in the outbox as bytes because WebKit rejected Blob writes during verification. A failed photo decode leaves the form available so the author can remove or replace the photo.

Verification used isolated Supabase, Mailpit, mobile WebKit and Chromium with live map tiles. A photo report entered review, a plain report reached the public map and a guest could only see the public report. Simulated GPS was used to move along and away from the track. No production reports were created.

## Аудит 1.4 · 22 декабря 2026

Полный список: docs/AUDIT.md. Закрыты права записи в учебном каталоге, добавлен выход из группы, SOS больше не выпадает из очереди. Экраны собраны из общих элементов `src/ui`, лендинг переписан в `src/landing`. Появились CLAUDE.md и команды `check`, `db:test`, `shots`, `previews`. Миграция 20261222120000 применена к рабочей базе, затем опубликован сайт. Живые экраны открываются без ошибок консоли.

## Приватность 1.5 · 22 декабря 2026

Скрыт автор публичных отчётов, добавлены удаление аккаунта и ссылка для близких `/watch`. Полный путь проверен через интерфейс на локальном Supabase: отчёт с фото, запрос старого клиента 1.4.0, все состояния ссылки, запрет и выполнение удаления. Выпуск 1.5.0: миграция и функции `account` и `guide` на рабочем проекте, затем APK и сайт. Живые экраны открываются без ошибок. Удаление настоящего аккаунта на рабочем проекте не испытано.
