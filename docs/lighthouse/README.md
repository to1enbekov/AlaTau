# Проверка production-сборки

18 декабря 2026. Chrome headless, мобильный профиль Lighthouse, http://127.0.0.1:4175/, пустой кэш, без ключей, аппаратное ускорение отключено. Метрики меняются от запуска к запуску. Локальный замер не характеризует связь в горах или физический телефон.

| Отчёт | Performance | Accessibility | Best Practices | SEO | PWA |
|---|---:|---:|---:|---:|---:|
| [Lighthouse 12.8.2](landing.json) | 93 | 100 | 100 | 100 | — |
| [Lighthouse 11.7.1](pwa.json) | — | — | — | — | 100 |

Для категории PWA использована версия 11.7.1, поскольку в 12.8.2 её нет. WebGL проверялся отдельным запуском Chromium. См. [лендинг](../screenshots/relief-desktop.png) и [карту](../screenshots/map-desktop.png).

В [измерении JavaScript](budget.txt) загружено 120 090 байт gzip на лендинге и 175 006 байт на /app. Скрипт суммирует gzip локальных JS, запрошенных чистым браузером с отключёнными WebGL и Service Worker. Бюджет не включает ленивые чанки 3D и карты, фотографии, кэш Workbox и опциональную облачную интеграцию. Для первого полного офлайн-кэша требуется больше трафика, около 4,3 МиБ.

После npm run build запустите npm run preview -- --host 127.0.0.1 --port 4175 и отдельно выполните

```sh
node scripts/budget.mjs
npm run screens
npx lighthouse http://127.0.0.1:4175/ --chrome-flags="--headless=new --disable-gpu --no-first-run" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=./docs/lighthouse/landing.json
npx --yes lighthouse@11.7.1 http://127.0.0.1:4175/ --chrome-flags="--headless=new --disable-gpu --no-first-run" --only-categories=pwa --output=json --output-path=./docs/lighthouse/pwa.json
```
