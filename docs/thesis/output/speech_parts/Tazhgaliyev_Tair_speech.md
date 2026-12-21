# Tazhgaliyev Tair — моя часть защиты

**Зона:** Требования, тесты и инструменты исследования

**Что сделано в моей зоне:** спецификация из 16 требований (ISO/IEC/IEEE 29148) и матрица трассировки; 32 приёмочных сценария; журнал дефектов (всего 21); форма согласия и протокол полевого теста

**Мои слайды:** 5, 7, 12, 15 · **время:** ~2:25

## Текст (RU)

*Начинаю после: Нурдос передаёт мне слово.*

### Слайд 5. Объект, предмет, гипотеза · 0:25

Объект исследования — процесс обмена информацией о безопасности и координации туристических групп в горах. Предмет — программные методы краудсорсинга опасностей, координации группы в реальном времени и доставки без сети. Наша гипотеза измерима: доставка через Realtime с локальной очередью доводит отметку, позицию и SOS до группы не дольше чем за 5 секунд в 95 процентах случаев, минимум в пять раз быстрее опроса раз в 30 секунд, и доставляет не меньше 95 процентов отметок, созданных без сети.

*→ Передать слово: «Аналоги и новизну представит Нурдос» (Нурдос).*

*Начинаю после: Нурдос передаёт мне слово.*

### Слайд 7. Роли и функции (use case) · 0:35

На диаграмме вариантов использования — пять ролей. Гость смотрит карту и индекс риска. Турист отмечает опасности, голосует, вступает в поход и отправляет SOS. Лидер создаёт поход с контрольным временем и приглашает участников. Модератор работает с тремя очередями отметок. Экстренный контакт получает сообщения эскалации.

*→ Передать слово: «Об архитектуре расскажет Сулеймен» (Сулеймен).*

*Начинаю после: Асылбек передаёт мне слово.*

### Слайд 12. Результаты: тестирование · 0:40

Итоговая оценка качества. Пройдено 29 из 32 приёмочных сценариев; три не запускались, потому что нужны реальные телефоны, внешний почтовый ящик и носитель казахского языка. SQL-тест подтвердил эскалацию на уровне очереди уведомлений. Lighthouse на мобильном профиле дал производительность 89 и доступность 100. Исследования удобства с туристами пока не было — мы честно указываем это как ограничение.

*→ Передать слово: «Предложения и эффект представит Асылбек» (Асылбек).*

*Начинаю после: Асылбек передаёт мне слово.*

### Слайд 15. Выводы · 0:45

Выводы. Гипотеза подтверждена в лабораторных условиях. Из 16 требований выполнено 13, частично — 2: вход по письму на внешний ящик и вычитка казахского текста, не проверено — 1: push на реальные телефоны. Готовность работы по методике — 87 процентов. До защиты мы проведём полевой тест на iPhone и Android, подключим свой почтовый сервер, проверим push и проведём пилот с участниками по согласию.

*→ Передать слово: «Завершит Нурдос» (Нурдос).*

## Text (EN)

*I start after Nurdos hands over to me.*

### Slide 5. Object, subject, hypothesis · 0:25

The object of the research is the process of exchanging safety information and coordinating tourist groups in the mountains. The subject is software methods for crowdsourcing hazards, real-time group coordination and delivery without a network. Our hypothesis is measurable: delivery through Realtime with a local queue brings a report, a position and an SOS to the group within 5 seconds in 95 percent of cases, at least five times faster than polling every 30 seconds, and delivers at least 95 percent of reports created offline.

*→ Hand over: "Nurdos will present analogues and novelty" (Nurdos).*

*I start after Nurdos hands over to me.*

### Slide 7. Roles and functions (use case) · 0:35

The use case diagram shows five roles. A guest views the map and the risk index. A hiker reports hazards, votes, joins a hike and sends an SOS. A leader creates a hike with a control return time and invites members. A moderator works with three queues of reports. An emergency contact receives escalation messages.

*→ Hand over: "Suleimen will present the architecture" (Suleimen).*

*I start after Assylbek hands over to me.*

### Slide 12. Results: testing · 0:40

The final quality assessment. 29 of 32 acceptance scenarios passed. Three were not run, because they need real phones, an external mailbox and a native Kazakh speaker. An SQL test confirmed the escalation at the level of the notification queue. Lighthouse on the mobile profile gave Performance 89 and Accessibility 100. We have not yet done a usability study with hikers, and we state this openly as a limitation.

*→ Hand over: "Assylbek will present the solution and its effect" (Assylbek).*

*I start after Assylbek hands over to me.*

### Slide 15. Conclusions · 0:45

Conclusions. The hypothesis is confirmed under laboratory conditions. Of 16 requirements, 13 are met and 2 are partially met: sign-in by e-mail to an external mailbox and proofreading of the Kazakh text. 1 is not verified yet: push notifications on real phones. The readiness of the work according to the methodology is 87 percent. Before the final defence we will run a field test on iPhone and Android, connect our own mail server, check push notifications and run a pilot with participants who give their consent.

*→ Hand over: "Nurdos will close" (Nurdos).*

## Мои вопросы комиссии (RU)

**Как вы проверили, что система работает?**

29 из 32 приёмочных сценариев, SQL-тесты эскалации и модерации, 7 измерений по 30 повторов на рабочем сервере, Lighthouse 5 прогонов.

**Откуда порог 5 секунд? Не выдуман ли он?**

Это инженерный порог приёмки из SRS: за 5 с турист проходит около 5,6 м при 4 км/ч, группа узнаёт об опасности, пока рядом. Порог проверен измерениями: p95 около 1 с.

**Что не проверено?**

Полевой тест на телефонах в горах, push на реальные устройства (R-15), письмо на внешний ящик (R-01), вычитка казахского (R-12), исследование удобства с туристами. Всё это в плане до итоговой защиты.

**Как работает индекс риска? Это вероятность?**

Нет, это не вероятность. R = 0,32·Погода + 0,28·Опасности + 0,16·Сложность + 0,14·Готовность + 0,10·Световой день; веса — экспертные, не откалиброваны по статистике. Он детерминирован: одинаковый вход даёт одинаковый результат.

## My committee questions (EN)

**How did you verify that the system works?**

29 of 32 acceptance scenarios, SQL tests of escalation and moderation, 7 measurements with 30 repetitions each on the production server, and 5 Lighthouse runs.

**Where does the 5-second threshold come from?**

It is an engineering acceptance threshold from the SRS: in 5 seconds a hiker at 4 km/h covers about 5.6 m, so the group learns about a hazard while it is still nearby. Measurements showed a 95th percentile of about 1 second.

**What has not been verified?**

A field test with phones in the mountains, push on real devices (R-15), e-mail to an external mailbox (R-01), proofreading of the Kazakh text (R-12) and a usability study with hikers. All of these are planned before the final defence.

**How does the risk index work? Is it a probability?**

No, it is not a probability. R = 0.32 Weather + 0.28 Hazards + 0.16 Difficulty + 0.14 Readiness + 0.10 Daylight. The weights are expert weights and are not calibrated on statistics. It is deterministic: the same input always gives the same result.

*Подготовка: прочитать свой текст вслух 3 раза с таймером; уметь объяснить свою часть — что она делает, почему так и как проверена; на чужой вопрос не отвечать первым, а дополнять одной фразой.*
