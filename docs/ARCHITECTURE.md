## Architecture figures for version 1.3.0

| View | PNG, 2800 × 1750 | Vector PDF |
|---|---|---|
| Components and failure modes | [PNG](architecture/architecture.png) | [PDF](architecture/architecture.pdf) |
| Deployment boundaries | [PNG](architecture/deployment.png) | [PDF](architecture/deployment.pdf) |
| Core entity relationships | [PNG](architecture/er.png) | [PDF](architecture/er.pdf) |
| Hazard delivery | [PNG](architecture/report-realtime.png) | [PDF](architecture/report-realtime.pdf) |
| SOS and cancellation | [PNG](architecture/sos.png) | [PDF](architecture/sos.pdf) |

The browser and Capacitor app share a client-side implementation. Hosted Supabase provides authorization, persistent state, spatial queries and live events. The application reads the authorized rows again after a change. Six-digit email verification, browser fallback links and deployment prerequisites are covered in [SETUP](SETUP.md). Measurement scope is described in [SUMMARY](evidence/SUMMARY.md).

# Архитектура AlaTau

Один клиент React собирается в PWA и локальные ресурсы Capacitor. Вход по email использует Supabase Auth, на Android код защищён PKCE. На корневом адресе браузер показывает лендинг. Android начинает с карты. React Router открывает глубокие ссылки, Vercel возвращает index.html, Service Worker делает то же без сети. Карта и модель высот загружаются отдельными модулями.

## Компоненты

```mermaid
flowchart TB
  Browser[PWA] --> Client[React и React Router]
  Client --> Local[Локальные уведомления Android]
  APK[Capacitor Android] --> Client
  Client --> Landing[Лендинг и Three.js]
  Client --> Shell[Карта, группа, SOS, маршруты, профиль]
  Client --> Admin[Панель модератора]
  Shell --> Store[Состояние похода]
  Admin --> Store
  Store --> Offline[IndexedDB и Workbox]
  Store --> Demo[Локальный сценарий]
  Shell --> Maps[MapLibre, OpenFreeMap, AWS DEM]
  Shell --> Social[Афиша и возвращения]
  Social --> Board[RPC board и RLS]
  Board --> DB
  Shell --> Export[GPX, JPG, видео на устройстве]
  Shell --> Risk[Оценка риска]
  Risk --> LocalForecast[IndexedDB]
  LocalForecast --> Proxy[Edge Function weather]
  Proxy --> Cache[(weather_cache)]
  Proxy --> Weather[Open-Meteo]
  Store --> API[Supabase Auth и Data API]
  API --> DB[(PostgreSQL, PostGIS, RLS)]
  Store --> Storage[Закрытое Storage]
  DB --> Realtime[Realtime]
  Realtime --> Store
  Store --> Edge[Edge Functions]
  Edge --> DB
  Edge --> Channels[Web Push, опциональная LLM]
```

Ключевые модули в src/trail. state.js хранит текущее состояние, Sync.jsx восстанавливает снимок, меняет подписки и запускает повторы, refresh.js загружает разрешённые RLS записи. Context авторизации отделён от профиля похода. Старые пути маркетплейса загружаются лениво в отдельном контейнере. В демо remote() не выдаёт клиент БД, события изменяют только состояние симуляции.

## Поток данных

```mermaid
flowchart LR
  User[Пользователь] --> Mode{Режим}
  Mode -->|Демо| Sim[Синтетические события в памяти]
  Mode -->|Без проекта| Local[Локальный снимок]
  Mode -->|Вход выполнен| Outbox[(Очередь владельца)]
  Outbox -->|Есть сеть и сессия| Dispatch[dispatch.js]
  Dispatch -->|JPEG| Photos[Storage]
  Dispatch -->|UUID и данные| Policy[RPC или запись с RLS]
  Policy --> DB[(PostGIS)]
  Policy -->|Ошибка сети| Outbox
  DB -->|Изменение| Pull[Realtime и повторная выборка]
  Pull --> UI[Интерфейс]
  DB -->|Триггеры| Queue[(deliveries)]
  Timer[pg_cron] --> Notify[notify]
  Notify -->|Эксклюзивное получение пачки| Queue
  Notify --> Channels[Подписанные устройства и чаты]
```

Фото перекодируется в JPEG. Пользователь указывает разрешение на передачу конкретного фото модели. Модератор принимает окончательное решение. Голос привязан к уникальной паре наблюдателя и отчёта. Срок жизни считается от времени наблюдения. Выборки по радиусу и коридору используют PostGIS. Геопроверка сопоставляет присланные координаты и не подтверждает подлинность GPS.

## Сущности и связи

Диаграмма охватывает новую часть проекта. USERS означает auth.users. Таблицы бронирования связаны через прежний профиль public.users.

```mermaid
erDiagram
  USERS ||--o| MODERATORS : role
  USERS ||--o| USER_REPUTATION : score
  USERS ||--o{ REPORT_AUTHORS : submits
  HAZARD_REPORTS ||--o| REPORT_AUTHORS : private
  HAZARD_TYPES ||--o{ HAZARD_REPORTS : lifetime
  HAZARD_REPORTS ||--o{ HAZARD_VOTES : evaluated
  USERS ||--o{ HAZARD_VOTES : votes
  ROUTE_TRACKS ||--o{ GROUPS : follows
  USERS ||--o{ GROUPS : leads
  GROUPS ||--o| GROUP_INVITES : invites
  GROUPS ||--|{ GROUP_MEMBERS : includes
  USERS ||--o{ GROUP_MEMBERS : joins
  GROUP_MEMBERS ||--o| LIVE_LOCATIONS : shares
  GROUP_MEMBERS ||--o| HIKE_WATCH : link
  GROUPS ||--o{ GROUP_CHECKPOINTS : defines
  GROUP_CHECKPOINTS ||--o{ CHECKINS : visited
  GROUP_MEMBERS ||--o{ CHECKINS : records
  GROUP_MEMBERS ||--o{ GROUP_MESSAGES : writes
  GROUPS o|--o{ SOS_EVENTS : receives
  USERS ||--o{ SOS_EVENTS : initiates
  USERS ||--o| MEDICAL_INFO : owns
  USERS ||--o{ EMERGENCY_CONTACTS : designates
  EMERGENCY_CONTACTS ||--o| CONTACT_INVITES : consent
  USERS ||--o{ PUSH_SUBSCRIPTIONS : authorizes
  USERS ||--o{ DELIVERIES : receives
  USERS ||--o{ AI_REQUESTS : requests
  USERS ||--o| HIKING_PREFERENCES : chooses
  USERS ||--o{ OFFLINE_PACKAGES : downloads
  ROUTE_TRACKS ||--o{ OFFLINE_PACKAGES : describes
  USERS ||--o{ OFFICIAL_ALERTS : publishes
```

## SOS

```mermaid
sequenceDiagram
  actor H as Турист
  participant A as Клиент
  participant Q as IndexedDB
  participant D as Postgres
  participant N as notify
  participant R as Группа, контакты, модераторы
  H->>A: Выбор причины и удержание 3 секунды
  A->>A: Запрос GPS с тайм-аутом
  alt Демо
    A-->>H: Только учебное событие
  else Нет облачной сессии
    A-->>H: Ручной вызов и черновик SMS
  else Пользователь вошёл
    A->>Q: Сохранить событие с UUID
    opt Нет сети
      A-->>H: Ожидает отправки, доступны ручные каналы
    end
    Q->>D: При наличии сети и активного клиента
    D->>D: Проверить RLS, создать задания
    D-->>A: Запись принята
    D-->>R: Realtime с ограничениями доступа
    N->>D: Получить задания по таймеру
    N-->>R: Попытки Web Push
    N->>D: Результат каждого канала
    opt Ложная тревога
      H->>A: Отмена
      A->>D: Установить cancelled_at
      D->>D: Удалить неотправленные и создать отмену
      N-->>R: Извещение об отмене
    end
  end
```

Звонок и SMS запускаются отдельным нажатием. Приложение не вызывает спасателей автоматически. Неотправленная тревога без попыток удаляется при отмене прямо на устройстве. После попытки отправки отмена идёт в той же очереди за событием. Запись в БД не подтверждает прочтение адресатом.

## Доступ и устойчивость

- GPS публикуется только при согласии участника, после старта и до возврата, с предельным сроком 12 часов после контрольного времени. При возврате позиции удаляются. RLS скрывает позиции старше 15 минут, обслуживание очищает их. Фоновая работа браузера ограничена операционной системой.
- Медицинская карта доступна владельцу и членам одной активной группы при действующем SOS автора не старше 12 часов. Сама роль модератора таких прав не даёт. Модератор видит маршруты групп и координаты тревог. Маркер группы обозначает цель маршрута.
- Снимки облачной группы исключают медицинские сведения и таблицу живых позиций. Неотправленные сообщения и координаты SOS могут оставаться в IndexedDB. Защищайте устройство, не используйте общий профиль браузера. Закрытый клиент не гарантирует фоновую отправку.
- На первом запуске Workbox сохраняет локальные экраны и схему. Офлайн-карта использует подготовленное изображение DEM и GeoJSON, без онлайн-подложки OpenFreeMap. Кэш высотных тайлов не гарантирует доступность всей векторной карты.
- Оценка риска и памятки доступны независимо от внешней модели. Без свежей ленты или погоды полный балл скрывается. Правила и ограничения описаны в [модели](RISK_MODEL.md).
