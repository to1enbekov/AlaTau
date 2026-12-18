# Установка AlaTau

## 1. Демо и локальный запуск

Требуются Node.js 22 и npm. Для демонстрации достаточно [открыть сайт](https://alatau-diploma-nurdos.vercel.app/) и нажать «Демо». В APK используйте Профиль → Демо. Часы сценария останавливаются при скрытии вкладки. В локальном режиме изменения остаются на устройстве. Копии данных разных браузеров не синхронизируются.

```powershell
git clone --branch main https://github.com/to1enbekov/AlaTau.git
Set-Location AlaTau
npm ci
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run e2e
npm run preview -- --host 127.0.0.1 --port 4175
```

Для разработки используйте npm run dev. Для автономного показа сначала откройте production-сборку онлайн, дождитесь завершения установки Service Worker, обновите страницу и проверьте запуск демо в авиарежиме. На Android в Chrome нажмите «Установить» или выберите установку в меню. На iOS откройте в Safari меню «Поделиться» → «На экран Домой». Встроенный браузер Telegram может потребовать перехода во внешний браузер. Встроенная схема с рельефом работает без интернета. Скачивание конкретного трека в «Маршрутах» добавляет локальный пакет с высотными тайлами, памятками и снимком отметок. Удаление находится там же.

## 2. Отдельный проект Supabase

В проверенной организации уже заняты оба бесплатных места. Платный проект не создавался. Для облачного запуска нужен **новый пустой** проект Free с доступной квотой. Не подключайте существующие базы других приложений. Миграция 20250101000004 заменяет старый каталог, повторный запуск на базе с данными опасен. Телеметрия и лечебные сведения требуют отдельной политики обработки данных до допуска реальных участников.

Команды ниже используют CLI 3.7.0 и PowerShell. Вводите идентификатор нового проекта явно во всех командах. Не используйте сохранённую привязку исходной рабочей копии. Включите PostGIS в схеме extensions, если проект не разрешает установку из миграции.

```powershell
npx --yes supabase@3.7.0 login
$ref = Read-Host 'Project ref нового пустого проекта'
if ($ref -notmatch '^[a-z0-9]{20}$') { throw 'Проверьте project ref' }
npx --yes supabase@3.7.0 db push --remote=$ref --dry-run
```

Проверьте адрес и список из 12 миграций. Затем примените их к новому проекту и загрузите линии 15 маршрутов. Для psql задайте DATABASE_URL прямого подключения или Session Pooler в защищённой среде терминала. Можно выполнить содержимое supabase/seed.sql в SQL Editor проекта.

```powershell
npx --yes supabase@3.7.0 db push --remote=$ref
if ($LASTEXITCODE) { throw 'Миграции не выполнены' }
psql "$env:DATABASE_URL" -X -1 -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

Проверьте в SQL Editor, что все 15 линий валидны и в публикации есть таблицы из миграции mountain_safety. Синтетические опасности и туристы формируются на устройстве в src/trail/scenario.js, examples.js и board.js. Они намеренно не загружаются в публичную ленту.

```sql
select id, extensions.st_isvalid(geom) from public.route_tracks;
select tablename from pg_publication_tables where pubname='supabase_realtime';
select id, public, file_size_limit from storage.buckets where id='hazards';
```

В Auth разрешите Email OTP / Magic Link. Укажите Site URL сайта и разрешённые адреса возврата https://alatau-diploma-nurdos.vercel.app/app/profile и `https://alatau-diploma-nurdos.vercel.app/app/profile**` для приглашений. Для разработки добавьте соответствующие адреса на 127.0.0.1. Отключите неиспользуемые способы входа. Создайте тестовый аккаунт через ссылку из письма. Для назначения модератора выполните под владельцем базы, подставив его реальный UUID.

```sql
insert into public.moderators(user_id) values ('<UUID из раздела пользователей Auth>') on conflict do nothing;
```

Строгий RLS применён к пользовательским данным. Не публикуйте схему trail_private через Data API. Для тестового экземпляра с пустой лентой выполните psql "$env:DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/safety.sql. Повторите для supabase/tests/board.sql, чтобы проверить доступ к заявкам, приём в группу и публикацию. Обе проверки создают синтетические записи и завершаются откатом. В локальной проверке использовался изолированный PostgreSQL с PostGIS и минимальными таблицами Storage. Этот тест не подтверждает работу реального почтового сервиса, Storage API, Realtime или доставки.

## 3. Клиент и сервер

В корне создайте игнорируемый .env.local. На клиент идут только две переменные. Скопируйте URL проекта и его публичный publishable или legacy anon key. Не используйте secret или service_role key.

```dotenv
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<публичный ключ>
```

В отдельном .env.edge укажите только серверные переменные из [.env.example](../.env.example). Файл исключён из git и загрузки Vercel. Менеджер Supabase передаёт SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY функциям сам.

| Переменные | Назначение |
|---|---|
| APP_URL | https://alatau-diploma-nurdos.vercel.app без завершающего слеша |
| TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET | Токен своего бота и отдельная случайная строка base64url |
| CRON_SECRET | Другая длинная случайная строка для вызова notify |
| VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT | Пара Web Push и действующий mailto адрес администратора |
| LLM_BASE_URL, LLM_MODEL, LLM_API_KEY | Опциональный HTTPS-адрес совместимого API до /chat/completions, модель и ключ. Не включайте платный провайдер. Без этих переменных работают правила |

Сгенерируйте пару VAPID в приватной консоли. Команду генерации случайной строки выполните дважды для независимых секретов. Не публикуйте вывод.

```powershell
npx --yes web-push generate-vapid-keys
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
npx --yes supabase@3.7.0 secrets set --remote=$ref --env-file .env.edge
npx --yes supabase@3.7.0 functions deploy telegram-auth bot guide notify --remote=$ref --use-api
```

В supabase/config.toml проверка JWT на шлюзе выключена для этих функций. Внутри guide проверяется пользователь Auth, telegram-auth проверяет подпись Telegram и при связывании текущий аккаунт, bot и notify проверяют разные секреты. Не отключайте эти проверки.

## 4. Оповещения

В Supabase Vault создайте секреты **alatau_notify_url** со значением https://<ref>.supabase.co/functions/v1/notify и **alatau_cron_secret** со значением CRON_SECRET. Выполните [schedule.sql](../supabase/schedule.sql) в SQL Editor. Он создаёт задачу alatau-safety-minute. Проверьте результат в cron.job_run_details и HTTP-статусы в net._http_response. Для остановки используйте select cron.unschedule('alatau-safety-minute'). Без задачи доставка и обслуживание сроков не работают.

В профиле разрешите Web Push после установки PWA. На iOS нужна установленная на домашний экран PWA и iOS 16.4 или новее. Получатель приглашения в экстренные контакты должен войти, открыть одноразовую ссылку и подтвердить связь. Само сохранение телефона не отправляет SMS. Кнопка SMS открывает черновик в системном приложении. Получателя и отправку подтверждает пользователь.

Для Telegram нужен владелец @aalatau_bot. В BotFather настройте домен alatau-diploma-nurdos.vercel.app, кнопку меню и URL Mini App https://alatau-diploma-nurdos.vercel.app/app. При смене бота обновите также имя в компонентах LandingPage и Account и в унаследованном интерфейсе. Проверьте, что бот не обслуживает другой действующий webhook. Следующая команда заменяет его и предназначена только для выделенного бота. Подставьте те же переменные в окружение локального терминала.

```powershell
$hook = @{ url = "https://$ref.supabase.co/functions/v1/bot"; secret_token = $env:TELEGRAM_WEBHOOK_SECRET; allowed_updates = @('message') }
Invoke-RestMethod -Method Post -Uri ("https://api.telegram.org/bot" + $env:TELEGRAM_BOT_TOKEN + "/setWebhook") -ContentType 'application/json' -Body ($hook | ConvertTo-Json)
```

Получатель запускает /start в личном чате, связывает Telegram в профиле и включает соответствующий переключатель. Проверяйте на отдельных тестовых аккаунтах с согласованным учебным сценарием. Не звоните 112 для теста.

## 5. Публикация PWA

Приложение размещается в корне домена. В Vercel Hobby используйте Vite, npm run build, dist и правила SPA из vercel.json. Для этого форка создан отдельный alatau-diploma-nurdos. Сначала убедитесь в правильности выбранного проекта. Внесите две VITE-переменные через Settings → Environment Variables → Production или по приглашению CLI.

```powershell
npx vercel link --project alatau-diploma-nurdos --scope to1enbekovs-projects --yes
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
npx vercel deploy --prod --yes --scope to1enbekovs-projects
```

При смене домена обновите APP_URL, redirect allowlist, адреса в index.html и src/trail/links.js, а также Telegram. Проверьте прямое открытие /app/group, /app/sos, /admin, manifest.webmanifest и sw.js. В новом браузере пройдите авторизацию, приглашение второго участника, остановку GPS и возврат. Выйдите из аккаунта перед передачей устройства.

## 6. APK и подпись

Capacitor использует dist, приложение kz.alatau.diploma, Android SDK 36, minSdk 24 и JDK 21. Для локального debug APK выполните

```powershell
npm run build
npx cap sync android
Push-Location android
try { .\gradlew.bat assembleDebug } finally { Pop-Location }
```

APK появится в android/app/build/outputs/apk/debug/. В Actions на форке уже настроены секреты ANDROID_KEYSTORE_BASE64 (PKCS12, alias alatau) и ANDROID_STORE_PASSWORD. Ключ хранится отдельно от git. Не меняйте сертификат для обновления установленной версии. Храните защищённую резервную копию и проверьте возможность восстановления на другом устройстве. После подключения облака добавьте **Actions Variables** VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY. Веб-деплой не обновит уже установленный APK.

После зелёного CI поставьте новый уникальный тег vX.Y.Z на протестированный main и отправьте тег в origin. Workflow Android создаёт GitHub Release с подписанным AlaTau.apk и SHA256SUMS.txt. Сверьте Get-FileHash .\AlaTau.apk -Algorithm SHA256 с опубликованным файлом. Проверка подписи выполняется в CI через apksigner. Испытания на реальном телефоне, включая энергосбережение, фоновые разрешения и обработчики tel и sms, остаются обязательными.

## 7. Воспроизводимый показ

Установите браузеры командой npx playwright install chromium webkit, а FFmpeg добавьте в PATH. В одном терминале запустите npm run build и npm run preview -- --host 127.0.0.1 --port 4175. В другом запустите npm run demo:video. Скрипт прогревает Service Worker, закрывает страницу и заново открывает корень с отключённой сетью. Запись идёт в docs/demo.mp4. Внешних отправок в демо нет.

Для снимков запустите npm run dev -- --host 127.0.0.1 --port 5173 и npm run screens. Для отдельной проверки WebGL, экспорта и тестовой геолокации доступны node scripts/map-check.mjs и node scripts/media-check.mjs. Геопозиция в последнем задаётся Playwright. При запуске тестов приложения оставляйте переменные облачной базы пустыми. На физических устройствах используйте [протокол](FIELD_TEST.md).
