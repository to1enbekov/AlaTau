# Tajibayev Assylbek — моя часть защиты

**Зона:** Мобильный интерфейс и взаимодействие

**Что сделано в моей зоне:** React-приложение (SPA): карта MapLibre с 3D-рельефом, отметка об опасности, экран группы, SOS с координатами, маршруты и индекс риска; офлайн-очередь IndexedDB; PWA и APK (Capacitor); демо-режим

**Мои слайды:** 11, 13, 14 · **время:** ~1:40 + живое демо 1–2 мин

## Текст (RU)

*Начинаю после: Сулеймен передаёт мне слово.*

### Слайд 11. Результаты: приложение · 0:40

Это настоящие экраны приложения: карта с отметками и 3D-рельефом, форма отметки, группа с предупреждением об отставании и экран SOS с координатами и кнопками звонка и SMS. Если позволит время, покажем один сценарий вживую: отметка с телефона появляется на ноутбуке без обновления страницы. Если связи нет, у нас есть видео и офлайн-демо.

*Демо: телефон → «Отметка» → «Камнепад» → «Отправить»; на ноутбуке отметка появляется за ~1 с без обновления. Нет сети — включить видео crowdsourcing-live.mp4. SOS по-настоящему не отправлять.*

*→ Передать слово: «О тестировании расскажет Тайр» (Тайр).*

*Начинаю после: Тайр передаёт мне слово.*

### Слайд 13. Разработанные предложения · 0:30

Наше решение состоит из четырёх блоков: краудсорсинг отметок с проверкой, координация группы в реальном времени, SOS и эскалация пропуска возвращения, офлайн-режим и индекс риска. Требования мы описали по стандарту ISO/IEC/IEEE 29148, а данные храним только синтетические, учитывая закон РК о персональных данных.

### Слайд 14. Ожидаемый эффект · 0:30

Практический эффект: события безопасности доходят до группы в 18,4 раза быстрее, чем при опросе, медиана 0,90 секунды, и ни одна отметка без сети не потерялась. Платформа уже доступна как сайт, PWA и APK. Апробация в полевых условиях запланирована до итоговой защиты.

*→ Передать слово: «Выводы представит Тайр» (Тайр).*

## Text (EN)

*I start after Suleimen hands over to me.*

### Slide 11. Results: the application · 0:40

These are the real screens of the application: the map with hazard reports and 3D relief, the report form, the group with a separation warning, and the SOS screen with coordinates and buttons to call and send an SMS. If time allows, we will show one scenario live: a report sent from a phone appears on the laptop without refreshing the page. If there is no connection, we have a video and the offline demo.

*Demo: phone → "Report" → "Rockfall" → "Send"; on the laptop the report appears in about 1 s without a refresh. No network — play the video crowdsourcing-live.mp4. Do not send a real SOS.*

*→ Hand over: "Tair will present the testing" (Tair).*

*I start after Tair hands over to me.*

### Slide 13. Developed solution · 0:30

Our solution consists of four blocks: crowdsourced reports with verification, real-time group coordination, SOS with escalation of a missed return, and offline mode with the risk index. We wrote the requirements according to ISO/IEC/IEEE 29148, and we store only synthetic data, in line with the Law of Kazakhstan on personal data.

### Slide 14. Expected effect · 0:30

The practical effect: safety events reach the group 18.4 times faster than with polling, with a median of 0.90 seconds, and not a single offline report was lost. The platform is already available as a website, a PWA and an APK. Field approbation is planned before the final defence.

*→ Hand over: "Tair will present the conclusions" (Tair).*

## Мои вопросы комиссии (RU)

**Почему не нативное приложение?**

PWA и Capacitor ставятся без магазинов на iOS и Android из одного кода и работают офлайн; нативная разработка — два кода и платные аккаунты.

**Как приложение работает без сети?**

Оболочку приложения кэширует Service Worker, поэтому оно открывается без интернета. Отметки, сообщения, чек-ины и SOS сохраняются в очереди IndexedDB с уникальным UUID и отправляются автоматически, когда сеть появляется; повтор не создаёт дубликат. В замере все 30/30 отметок доставлены, p95 — 3,55 с после восстановления связи. Звонок 112 и SMS работают через мобильную сеть без интернета.

**Как работает детектор отставания?**

Он считается на телефоне: если расстояние до лидера больше порога, который задаёт лидер, или участник ушёл дальше 150 м от трека — предупреждение получают лидер и участник. В замере сработал 30 раз из 30, p95 0,54 с, ложных срабатываний 0.

**Как установить приложение?**

С сайта как PWA: на Android — кнопка «Установить», на iPhone — «Поделиться → На экран „Домой“». Для Android есть APK в GitHub Releases. Магазины приложений не нужны.

## My committee questions (EN)

**Why not a native app?**

PWA and Capacitor install without app stores on iOS and Android from one code base and work offline. Native development would mean two code bases and paid developer accounts.

**How does the app work without a network?**

The service worker caches the app shell, so it opens without internet. Reports, messages, check-ins and SOS are stored in an IndexedDB queue with a unique UUID and sent automatically when the network returns; a repeat does not create a duplicate. In the measurement all 30/30 reports were delivered, p95 3.55 s after reconnection. The call to 112 and SMS work over the mobile network without internet.

**How does the separation detector work?**

It runs on the phone: if the distance to the leader exceeds the threshold set by the leader, or the member is more than 150 m from the track, both the leader and the member get a warning. In the measurement it fired 30 times out of 30, p95 0.54 s, with 0 false alarms.

**How is the app installed?**

From the website as a PWA: on Android the "Install" button, on iPhone "Share → Add to Home Screen". For Android there is also an APK in GitHub Releases. No app store is needed.

*Подготовка: прочитать свой текст вслух 3 раза с таймером; уметь объяснить свою часть — что она делает, почему так и как проверена; на чужой вопрос не отвечать первым, а дополнять одной фразой.*
