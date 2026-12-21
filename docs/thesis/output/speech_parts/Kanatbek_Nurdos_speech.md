# Kanatbek Nurdos — моя часть защиты

**Зона:** Руководство, литература и методика

**Что сделано в моей зоне:** распределение работы; обзор литературы (48 проверенных источников) и анализ аналогов; методика измерений и план данных; сборка пояснительной записки, презентации и декларации об ИИ

**Мои слайды:** 1, 2, 3, 4, 6, 16 · **время:** ~3:30

## Текст (RU)

### Слайд 1. Титульный слайд · 0:30

Здравствуйте, уважаемые члены комиссии. Мы — команда группы IT2-2310. Тема нашего дипломного проекта — «Разработка мобильной платформы обеспечения безопасности горного туризма на основе краудсорсинга и координации туристических групп». Платформа называется AlaTau. Коротко: туристы отмечают опасности на общей карте, группа видит друг друга в реальном времени, а сигнал SOS доходит до группы примерно за секунду.

### Слайд 2. Цель и задачи · 0:40

Цель работы — разработать и проверить мобильную платформу, которая объединяет сообщения туристов об опасностях, координацию группы в походе и SOS, работающий при слабой связи. Для этого мы решили шесть задач: проанализировали источники и аналоги, составили спецификацию из 16 требований с измеримыми порогами, спроектировали архитектуру, реализовали жизненный цикл отметок, координацию группы, SOS и офлайн-очередь, разработали прозрачный индекс риска и проверили систему тестами и повторными замерами.

### Слайд 3. Студенты в группе · 0:25

Работа выполнена командой из четырёх человек. На слайде показано, кто за что отвечал: обзор литературы и методика, серверная часть и база данных, мобильный интерфейс, требования и тестирование. Требования, архитектуру и интеграционные проверки мы согласовывали вместе.

### Слайд 4. Актуальность · 1:00

Почему эта тема важна. По данным ДЧС, которые приводит Казинформ, в 2025 году в горах Алматы проведено 410 поисково-спасательных операций и спасено 617 человек. Иле-Алатауский национальный парк в 2025 году посетили около 945,9 тысячи человек. При этом свежий камнепад или размытая переправа известны только тем, кто их видел: предупреждения теряются в чатах. Лидер не видит, что участник отстал, а пропуск времени возвращения замечают поздно. В горах часто нет мобильного интернета. С октября 2026 года в Алматы работает регистрация походов Almaty Hike, но она сообщает спасателям о плане, а не помогает группе на тропе.

*→ Передать слово: «Об объекте и гипотезе расскажет Тайр» (Тайр).*

*Начинаю после: Тайр передаёт мне слово.*

### Слайд 6. Аналоги и новизна · 0:45

Мы сравнили AlaTau с аналогами. FriendHike помогает найти попутчиков и уже знает маршруты Алматы, но отметок об опасностях и SOS у него не описано. AllTrails Live Share отправляет вашу позицию контактам по ссылке — это не карта группы. Varsom RegObs в Норвегии — лучший пример сбора наблюдений об опасностях, но он не координирует группы. Наша новизна — сочетание для одной группы на одном маршруте: отметки со сроком жизни и взвешенными голосами, живая карта группы с предупреждениями, эскалация пропуска возвращения и SOS без интернета.

*→ Передать слово: «Роли пользователей покажет Тайр» (Тайр).*

*Начинаю после: Тайр передаёт мне слово.*

### Слайд 16. Благодарим за внимание · 0:10

Спасибо за внимание. Мы готовы ответить на ваши вопросы.

*→ Это конец выступления, после него — вопросы.*

## Text (EN)

### Slide 1. Title · 0:30

Good afternoon, dear members of the committee. We are the team of group IT2-2310. The topic of our diploma project is "Development of a Mobile Platform for Mountain Tourism Safety Based on Crowdsourcing and Tourist Group Coordination". The platform is called AlaTau. In short: hikers mark hazards on a shared map, the group sees each other in real time, and an SOS reaches the group in about one second.

### Slide 2. Aim and objectives · 0:40

The aim of the work is to develop and verify a mobile platform that brings together hazard reports from hikers, coordination of a group during a hike, and an SOS that works with poor connectivity. To reach this aim we solved six tasks. We analysed scientific sources and existing applications. We wrote a specification of 16 requirements with measurable thresholds. We designed the architecture. We implemented the report lifecycle, group coordination, SOS and the offline queue. We designed a transparent risk index. And finally, we verified the system with tests and repeated measurements.

### Slide 3. Students in the team · 0:25

The work was done by a team of four. The slide shows who was responsible for what: literature review and methodology, the backend and the database, the mobile interface, and requirements and testing. The requirements, the architecture and the integration checks we agreed on together.

### Slide 4. Relevance · 1:00

Why does this topic matter? According to the Department of Emergency Situations, as reported by Kazinform, in 2025 rescuers carried out 410 search and rescue operations in the mountains of Almaty and rescued 617 people. Ile-Alatau National Park had about 945.9 thousand visitors in 2025. At the same time, a fresh rockfall or a washed-out river crossing is known only to the people who saw it: warnings get lost in chats. The leader does not see that a member has fallen behind, and a missed return time is noticed too late. Many valleys have no mobile internet at all. Since October 2026 Almaty has the Almaty Hike registration service, but it informs rescuers about the plan; it does not help the group on the trail.

*→ Hand over: "Tair will present the object and hypothesis" (Tair).*

*I start after Tair hands over to me.*

### Slide 6. Analogues and novelty · 0:45

We compared AlaTau with existing applications. FriendHike helps to find hiking partners and already knows the Almaty routes, but hazard reports and SOS are not described. AllTrails Live Share sends your location to contacts through a link; it is not a group map. Varsom RegObs in Norway is the best example of collecting hazard observations, but it does not coordinate groups. Our novelty is the combination for one group on one route: reports with a lifetime and weighted votes, a live group map with warnings, escalation of a missed return time, and an SOS without internet.

*→ Hand over: "Tair will show the user roles" (Tair).*

*I start after Tair hands over to me.*

### Slide 16. Thank you · 0:10

Thank you for your attention. We are ready to answer your questions.

*→ This is the end of the talk; questions follow.*

## Мои вопросы комиссии (RU)

**Почему эта тема, в чём актуальность?**

В 2025 году в горах Алматы 410 спасательных операций и 617 спасённых (Kazinform, 23.12.2025). Сведения об опасностях теряются в чатах, контроля группы на тропе нет.

**В чём новизна?**

В сочетании для одной группы на одном маршруте: отметки со сроком жизни и взвешенными голосами, живая карта группы с предупреждениями, эскалация пропуска возвращения и SOS без интернета. Отдельные технологии известны — новизна инженерная.

**Где у вас ИИ / машинное обучение?**

Модель мы не обучали и не выдаём за обученную. Интеллектуальная часть — прозрачная поддержка решений: индекс риска и взвешенное голосование. Ассистент на языковой модели (LLM — large language model) необязателен; без ключа работает на правилах. Причина — нет размеченных данных о происшествиях.

**Что сделано самостоятельно, где использовали ИИ?**

Код писал ИИ-агент GPT-6.3 Astra (Codex) по нашим заданиям, текст готовил Claude; готовые библиотеки и Supabase. Требования, приёмка, проверка результатов — команда. Всё раскрыто в декларации об ИИ.

## My committee questions (EN)

**Why this topic? Why is it relevant?**

In 2025 there were 410 rescue operations and 617 people rescued in the mountains of Almaty (Kazinform, 23.12.2025). Hazard information gets lost in chats, and nobody monitors the group on the trail.

**What is new in your work?**

The combination for one group on one route: reports with a lifetime and weighted votes, a live group map with warnings, escalation of a missed return and an SOS without internet. The individual techniques are known, so the novelty is an engineering one.

**Where is AI or machine learning?**

We did not train a model and we do not claim one. The intelligent part is transparent decision support: the risk index and weighted voting. The assistant based on a large language model is optional; without a key it works on rules. The reason is that there is no labelled incident data.

**What did you do yourselves, and where did you use AI?**

The code was written by the AI agent GPT-6.3 Astra in Codex following our tasks, and the text draft was prepared with Claude; we used ready-made libraries and Supabase. Requirements, acceptance and checking of the results were done by the team. Everything is disclosed in the AI declaration.

*Подготовка: прочитать свой текст вслух 3 раза с таймером; уметь объяснить свою часть — что она делает, почему так и как проверена; на чужой вопрос не отвечать первым, а дополнять одной фразой.*
