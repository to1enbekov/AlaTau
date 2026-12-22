# AlaTau · Горы Алматы

**[AlaTau 1.4.0](https://github.com/to1enbekov/AlaTau/releases/tag/v1.4.0)** · [Web app](https://alatau-diploma-nurdos.vercel.app/app) · [English evidence](docs/evidence/SUMMARY.md) · [Requirements](docs/SRS.md) · [Traceability](docs/TRACEABILITY.md) · [Architecture](docs/ARCHITECTURE.md) · [Screenshots](docs/screenshots/thesis/)

The six-digit sign-in flow is implemented. External email delivery requires owner-managed [SMTP and template activation](docs/SETUP.md). A pending SOS is not a delivery receipt. The application does not automatically contact emergency services.


[Сайт](https://alatau-diploma-nurdos.vercel.app/) · [Открыть карту](https://alatau-diploma-nurdos.vercel.app/app) · [Android APK и SHA-256](https://github.com/to1enbekov/AlaTau/releases/latest) · [История работы](PROGRESS.md)

**RU** · Мобильная платформа для безопасности горного туризма в окрестностях Алматы. Туристы отмечают опасности и сверяют наблюдения, группа видит участников и контролирует время возвращения. При происшествии можно продиктовать координаты, открыть набор 112 или подготовить SMS.

**Қазақша** · Алматы тауларындағы қауіпсіздікке арналған мобильді платформа. Туристер қауіп туралы хабарлап, басқа адамдардың мәліметтерін тексереді. Топ мүшелері бір-бірінің орнын және қайту уақытын бақылайды. Төтенше жағдайда координаттарды оқып беруге, 112 нөмірін теруге немесе SMS дайындауға болады.

**English** · A mobile platform for mountain tourism safety near Almaty. Hikers report hazards, check observations and coordinate their return. The SOS screen displays coordinates and opens the phone dialler or an SMS draft.

> **При угрозе жизни звоните [112](https://www.gov.kz/memleket/entities/emer/press/news/details/438709?lang=ru).** SOS передаётся группе через Supabase. Для Web Push нужна подписка. Звонок и отправку SMS подтверждает сам турист. В демо всё моделируется локально.
> **Қауіп төнсе, 112 нөміріне қоңырау шалыңыз.** Демо режимінде сигнал жіберілмейді.
> **In an emergency, call 112 directly.** Demo alerts stay on the device.

<img width="29%" alt="Карта с учебным камнепадом" src="docs/screenshots/v3/D/light-rockfall.webp"> <img width="29%" alt="Группа и предупреждение об отставании" src="docs/screenshots/v3/D/dark-group.webp"> <img width="29%" alt="Учебная тревога" src="docs/screenshots/v3/D/light-sos.webp">

## Выпуск 1.2.0

Вход по email, Realtime, подтверждение отчётов, позиции и SOS в группе, почасовой кэш прогноза и сохранённая карта. [Установка на iPhone](docs/IPHONE.md). Для массовой отправки ссылок входа нужен собственный SMTP.

[Итоги этапа 3](docs/ETAP3_REPORT.md) · [Две сессии Realtime, MP4](docs/crowdsourcing-live.mp4) · [Проверка](docs/LIVE.md) · [Скриншоты](docs/screenshots/v3/)

[Что изменилось по 30 пунктам](docs/ETAP2_REPORT.md) · [Автономный показ, MP4](docs/demo.mp4) · [Новые скриншоты](docs/screenshots/v2/) · [Испытания на двух телефонах](docs/FIELD_TEST.md)

В каталоге 15 маршрутов с линиями OSM и высотами Terrarium. У каждого есть оценка по дням, профиль и пролёт с выгрузкой видео в совместимом браузере. Афиша объединяет набор участников и ленту возвращений. В личном трекере можно сохранить GPX, добавить фото и поделиться карточкой 9:16.

## Разработка

Команды, структура папок и правила: [CLAUDE.md](CLAUDE.md). Что проверено и что осталось: [аудит](docs/AUDIT.md).

## Показ за минуту

1. Откройте сайт при наличии сети, дождитесь первой загрузки. Для автономного показа заранее перезагрузите страницу без сети. В APK ресурсы входят в сборку.
2. Нажмите **Демо** на лендинге или в профиле. На карте четыре участника. Нажмите паузу для ручного показа и используйте кнопку перехода вперёд.
3. На втором этапе откройте **Группу**. Дана отстаёт. На третьем и четвёртом этапах вернитесь на карту, откройте отметку камнепада и оценку в **Маршрутах**.
4. На пятом этапе откройте **SOS**. На шестом проверьте журнал в чате группы. Седьмой завершает поход. Повтор запускается круговой стрелкой. Выход из демо возвращает обычный режим.

## Состав

- Карта с рельефом и локальная схема, 13 типов отметок, голосование, сроки актуальности, репутация и модерация. Источники треков и ограничения описаны в [DATA](docs/DATA.md).
- Походы, приглашения, контрольные точки, чеклист, чат, сбор и предупреждения. Для совместной работы требуются Supabase, участники с аккаунтами и согласие на передачу GPS.
- SOS с удержанием три секунды, отмена, DD и DMS, шесть памяток. Доступны групповой SOS, Web Push и локальные уведомления Android.
- Прогноз по высотам, [объяснимый индекс риска](docs/RISK_MODEL.md), помощник с локальными правилами и опциональной моделью. Запись собственного пути и выгрузка GPX.
- Каталог, гиды, снаряжение, транспорт, жильё, афиша, челленджи, отзывы и кабинет продавца доступны через маршруты и профиль. Исходные примеры услуг и оплаты демонстрационные. Основные экраны и встроенные примеры услуг доступны на русском, казахском и английском. Пользовательские публикации и ответы поставщиков остаются на языке автора.

## Запуск · Іске қосу · Quick start

Node.js 22, npm. Для локального показа ключи не нужны. Кілтсіз іске қосуға болады. No credentials required for the demo.

```sh
npm ci
npm run dev
```

Для проверки установки и работы без сети используйте production-сборку.

```sh
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run e2e
npm run preview -- --host 127.0.0.1 --port 4175
```

## Технологии и материалы

React 19, Vite, Tailwind, Motion, i18next, MapLibre, Three.js, React Three Fiber, Workbox, IndexedDB, Capacitor, Supabase Auth, PostGIS, Storage, Realtime, Deno, GitHub Actions и Vercel. Геоданные © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), OpenFreeMap, Mapzen Terrain Tiles. Прогноз [Open-Meteo](https://open-meteo.com/).

[Установка и облако](docs/SETUP.md) · [Архитектура](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Что проверить](docs/TO_VERIFY.md) · [Развитие](docs/FUTURE.md) · [Аудит](docs/AUDIT.md) · [План](docs/PLAN.md) · [Lighthouse](docs/lighthouse/README.md) · [Светлая тема](docs/screenshots/light) · [Тёмная тема](docs/screenshots/dark)

Основано на [Suleimen05/AlaTau](https://github.com/Suleimen05/AlaTau), исходная ревизия 5275f7f. Разработка ведётся в публичном форке.
