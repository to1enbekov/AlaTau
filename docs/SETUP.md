## Email registration and sign-in with a six-digit code

The project uses six digits and a 60-second resend timer. The hosted free default mailer refused custom templates (HTTP 400, entitlement_required). Until SMTP is enabled, only project team mailboxes can receive the default browser link. A successful API request does not prove inbox delivery.

1. The owner enables two-step verification in the sending Google account, then opens [App passwords](https://myaccount.google.com/apppasswords) and creates a dedicated AlaTau password. Do not send it to a developer or store it in a repository, a screenshot or client settings.
2. Open the diploma project's [Authentication → Emails → SMTP Settings](https://supabase.com/dashboard/project/ercvcitjddmiwrwmydnm/auth/smtp). Enable custom SMTP. Enter the same full Gmail address as sender and username, sender name AlaTau, host smtp.gmail.com, port 465 with SSL, minimum interval 60 seconds. Enter the app password directly in the dashboard and save.
3. Under Authentication → Emails → Templates, copy the **entire** contents of [magic_link.html](../supabase/templates/magic_link.html) into Magic Link, then [confirmation.html](../supabase/templates/confirmation.html) into Confirm signup. Save each. Both show only `{{ .Token }}`. Do not add a confirmation URL. Supabase uses Confirm signup for new addresses and Magic Link for existing accounts. Alternatively run `npx supabase config diff` and then `npx supabase config push` after checking the linked project and the exact changes. The diff can show just the subjects, so verify both message bodies in the dashboard after saving. Verify OTP length 6 in Email provider settings.
4. In Authentication → Rate Limits increase email sends to a modest value such as 30 per hour if needed within the mailbox quota. Keep per-address cooldown and verification limits. Check Auth logs for rejection. A Gmail app password may be unavailable under managed account policies.
5. With two external mailboxes test both a first signup and a returning account. Check that each new message has a six-digit code and no link. Enter the code inside the installed PWA. Check the profile after reopening, sign out and repeat with the same address. The same account should open. If the code screen closes, enter the same email and select “I already have a code” without requesting another message. Previously issued links remain supported. Never record an active code. See [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) and [passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless).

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

Для разработки используйте npm run dev. Для автономного показа сначала откройте production-сборку онлайн, дождитесь завершения установки Service Worker, обновите страницу и проверьте запуск демо в авиарежиме. На Android в Chrome нажмите «Установить» или выберите установку в меню. На iOS откройте в Safari меню «Поделиться» → «На экран Домой». Встроенная схема с рельефом работает без интернета. Скачивание конкретного трека в «Маршрутах» добавляет локальный пакет с высотными тайлами, памятками и снимком отметок. Удаление находится там же.

## 2. Отдельный проект Supabase

Для этого форка уже создан отдельный бесплатный проект alatau-diploma в регионе ap-south-1. Для воспроизведения с нуля используйте отдельный пустой проект. Исторические миграции нельзя повторно запускать поверх заполненной базы. Не используйте проекты других приложений.

Команды ниже используют CLI 3.7.0 и PowerShell. Вводите идентификатор нового проекта явно во всех командах. Не используйте сохранённую привязку исходной рабочей копии. Включите PostGIS в схеме extensions, если проект не разрешает установку из миграции.

```powershell
npx --yes supabase@3.7.0 login
$ref = Read-Host 'Project ref нового пустого проекта'
if ($ref -notmatch '^[a-z0-9]{20}$') { throw 'Проверьте project ref' }
npx --yes supabase@3.7.0 link --project-ref $ref
npx --yes supabase@3.7.0 db push --remote=$ref --dry-run
```

Проверьте адрес и список миграций из папки supabase/migrations. Затем примените их к новому проекту и загрузите линии 15 маршрутов. Для psql задайте DATABASE_URL прямого подключения или Session Pooler в защищённой среде терминала. Можно выполнить содержимое supabase/seed.sql в SQL Editor проекта.

```powershell
npx --yes supabase@3.7.0 db push --remote=$ref
if ($LASTEXITCODE) { throw 'Миграции не выполнены' }
psql "$env:DATABASE_URL" -X -1 -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

Проверьте в SQL Editor, что все 15 линий валидны и в публикации есть таблицы из миграции mountain_safety. В training_reports находятся 15 примеров разного статуса для гостевого режима. Они не меняют индекс риска. Туристы в демо формируются на устройстве.

```sql
select id, extensions.st_isvalid(geom) from public.route_tracks;
select tablename from pg_publication_tables where pubname='supabase_realtime';
select id, public, file_size_limit from storage.buckets where id='hazards';
```

В Auth разрешите Email OTP / Magic Link. Укажите Site URL сайта и разрешённые адреса возврата https://alatau-diploma-nurdos.vercel.app/app/profile и `https://alatau-diploma-nurdos.vercel.app/app/profile**` для приглашений. Для разработки добавьте соответствующие адреса на 127.0.0.1. Отключите неиспользуемые способы входа. Создайте тестовый аккаунт, введя шестизначный код из письма в профиле. Для назначения модератора выполните под владельцем базы, подставив его реальный UUID.

```sql
insert into public.moderators(user_id) values ('<UUID из раздела пользователей Auth>') on conflict do nothing;
```

Строгий RLS применён к пользовательским данным. Не публикуйте схему trail_private через Data API. Для тестового экземпляра с пустой лентой выполните psql "$env:DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/safety.sql. Повторите для supabase/tests/board.sql, чтобы проверить доступ к заявкам, приём в группу и публикацию. Обе проверки создают синтетические записи и завершаются откатом. Проверка в новом проекте охватывает две учётные записи, видимость позиций в группе, создание и подтверждение отчётов, SOS и отмену. Для проверки доставки писем и системных оповещений используйте реальные устройства с согласия участников.

В Auth задайте Site URL своего домена, разрешите /app/profile, /app/profile?** и /app/profile/native. Включите подтверждение по email. Для общедоступной регистрации нужен [собственный SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Стандартная отправка ограничена участниками команды проекта. Для Android укажите SHA-256 сертификата подписи в public/.well-known/assetlinks.json. Для входа достаточно прочитать письмо на любом устройстве и ввести код в приложении. Сценарий проверки двух пользователей описан в [LIVE.md](LIVE.md).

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
| CRON_SECRET | Другая длинная случайная строка для вызова notify |
| VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT | Пара Web Push и действующий mailto адрес администратора |
| LLM_BASE_URL, LLM_MODEL, LLM_API_KEY | Опциональный HTTPS-адрес совместимого API до /chat/completions, модель и ключ. Не включайте платный провайдер. Без этих переменных работают правила |

Сгенерируйте пару VAPID в приватной консоли. Команду генерации случайной строки выполните дважды для независимых секретов. Не публикуйте вывод.

```powershell
npx --yes web-push generate-vapid-keys
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
npx --yes supabase@3.7.0 secrets set --remote=$ref --env-file .env.edge
npx --yes supabase@3.7.0 functions deploy account guide notify weather --remote=$ref --use-api
```

Функция guide проверяет пользователя через Auth. POST notify требует x-cron-secret. GET notify выдаёт только публичный ключ подписки.

## 4. Оповещения

В Supabase Vault создайте секреты **alatau_notify_url** со значением https://<ref>.supabase.co/functions/v1/notify и **alatau_cron_secret** со значением CRON_SECRET. Выполните [schedule.sql](../supabase/schedule.sql) в SQL Editor. Он создаёт задачу alatau-safety-minute. Проверьте результат в cron.job_run_details и HTTP-статусы в net._http_response. Для остановки используйте select cron.unschedule('alatau-safety-minute'). Без задачи доставка и обслуживание сроков не работают.

В профиле разрешите Web Push после установки PWA. На iOS нужна установленная на домашний экран PWA и iOS 16.4 или новее. Получатель приглашения в экстренные контакты должен войти, открыть одноразовую ссылку и подтвердить связь. Само сохранение телефона не отправляет SMS. Кнопка SMS открывает черновик в системном приложении. Получателя и отправку подтверждает пользователь.
В профиле включите уведомления отдельно на каждом устройстве. На iPhone для Web Push требуется установленная PWA и iOS 16.4+. Android показывает локальные уведомления при получении событий приложением и планирует напоминание на контрольное время. Если ОС остановила сеть или процесс, новые сигналы от группы могут не поступить. Время показа зависит от настроек энергосбережения. Проверяйте разрешение и реальную доставку заранее. Учебное демо не связывается с внешними получателями.

## 5. Публикация PWA

Приложение размещается в корне домена. В Vercel Hobby используйте Vite, npm run build, dist и правила SPA из vercel.json. Для этого форка создан отдельный alatau-diploma-nurdos. Сначала убедитесь в правильности выбранного проекта. Внесите две VITE-переменные через Settings → Environment Variables → Production или по приглашению CLI.

```powershell
npx vercel link --project alatau-diploma-nurdos --scope to1enbekovs-projects --yes
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
npx vercel deploy --prod --yes --scope to1enbekovs-projects
```

При смене домена обновите APP_URL, redirect allowlist, адреса в index.html и src/trail/links.js, AndroidManifest.xml и assetlinks.json. Проверьте прямое открытие /app/group, /app/sos, /admin, manifest.webmanifest и sw.js. В новом браузере пройдите авторизацию, приглашение второго участника, остановку GPS и возврат. Выйдите из аккаунта перед передачей устройства.

## 6. APK и подпись

Capacitor использует dist, приложение kz.alatau.diploma, Android SDK 36, minSdk 24 и JDK 21. Для локального debug APK выполните

```powershell
npm run build
npx cap sync android
Push-Location android
try { .\gradlew.bat assembleDebug } finally { Pop-Location }
```

APK появится в android/app/build/outputs/apk/debug/. В Actions на форке уже настроены секреты ANDROID_KEYSTORE_BASE64 (PKCS12, alias alatau) и ANDROID_STORE_PASSWORD. Ключ хранится отдельно от git. Не меняйте сертификат для обновления установленной версии. Храните защищённую резервную копию и проверьте возможность восстановления на другом устройстве. В настройках репозитория добавьте **Actions Secrets** VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY. Веб-деплой не обновит уже установленный APK.

После зелёного CI поставьте новый уникальный тег vX.Y.Z на протестированный main и отправьте тег в origin. Workflow Android создаёт GitHub Release с подписанным AlaTau.apk и SHA256SUMS.txt. Сверьте Get-FileHash .\AlaTau.apk -Algorithm SHA256 с опубликованным файлом. Проверка подписи выполняется в CI через apksigner. Испытания на реальном телефоне, включая энергосбережение, фоновые разрешения и обработчики tel и sms, остаются обязательными.

## 7. Воспроизводимый показ

Установите браузеры командой npx playwright install chromium webkit, а FFmpeg добавьте в PATH. В одном терминале запустите npm run build и npm run preview -- --host 127.0.0.1 --port 4175. В другом запустите npm run demo:video. Скрипт прогревает Service Worker, закрывает страницу и заново открывает корень с отключённой сетью. Запись идёт в docs/demo.mp4. Внешних отправок в демо нет.

Для снимков оставьте preview на порту 4175 и запустите npm run screens. Для обновления макетов на лендинге запустите npm run screens -- --preview и повторите сборку. Для отдельной проверки WebGL, экспорта и тестовой геолокации доступны node scripts/map-check.mjs и node scripts/media-check.mjs. Геопозиция в последнем задаётся Playwright. Команда npm run e2e использует изолированную сборку без сервера. Отдельный сценарий npm run test:e2e:live использует привязанный Supabase, см. [LIVE.md](LIVE.md). На физических устройствах используйте [протокол](FIELD_TEST.md).
