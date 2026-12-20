"""Рабочий лист (раздел 6, пункты А–Ж) и паспорт проекта EN/RU в оформлении образца
«Рабочий_лист_дипломка_заполнено.pdf»: синие заголовки, таблицы с тёмной шапкой и светлым столбцом подписей."""
import json, pathlib, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docxgen import fix_table_width, set_cell_shading

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
m, meta, rd = f['m'], f['meta'], f['readiness']
M1, M2, M3, M4, M5, M6, M7 = (m[k] for k in ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'])
c = f['req']['counts']
NAVY, HEAD, LABEL = RGBColor(0x1F, 0x3A, 0x5F), '1F3A5F', 'EAF1FB'
TBF = '[заполняет команда]'


def new():
    d = Document(str(TH / 'templates' / 'spec_template.docx'))
    s = d.sections[0]
    s.left_margin = s.right_margin = Cm(2.2); s.top_margin = s.bottom_margin = Cm(2.0)
    return d


def heading(d, t, first=False):
    p = d.add_paragraph()
    if not first:
        p.paragraph_format.page_break_before = True
    p.paragraph_format.space_after = Pt(14)
    r = p.add_run(t); r.bold = True; r.font.size = Pt(17); r.font.color.rgb = NAVY


def sub(d, t):
    p = d.add_paragraph(); p.paragraph_format.space_before = Pt(8); p.paragraph_format.space_after = Pt(6)
    r = p.add_run(t); r.bold = True; r.font.size = Pt(11.5); r.font.color.rgb = NAVY


def borders(t):
    b = OxmlElement('w:tblBorders')
    for e in ('top', 'bottom', 'left', 'right', 'insideH', 'insideV'):
        x = OxmlElement(f'w:{e}'); x.set(qn('w:val'), 'single'); x.set(qn('w:sz'), '4'); x.set(qn('w:color'), 'D5DCE6'); b.append(x)
    t._tbl.tblPr.append(b)


def grid(d, rows, widths, header=True, label_col=False, size=8.5):
    t = d.add_table(rows=len(rows), cols=len(rows[0])); t.alignment = WD_TABLE_ALIGNMENT.CENTER; borders(t)
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            cl = t.cell(i, j); cl.width = Cm(widths[j]); cl.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            p = cl.paragraphs[0]; p.paragraph_format.space_after = Pt(1.5); p.paragraph_format.space_before = Pt(1.5); p.paragraph_format.line_spacing = 1.05
            r = p.add_run(str(v)); r.font.size = Pt(size)
            if header and i == 0:
                set_cell_shading(cl, HEAD); r.bold = True; r.font.color.rgb = RGBColor(255, 255, 255)
            elif label_col and j == 0:
                set_cell_shading(cl, LABEL); r.bold = True
    fix_table_width(t, widths)
    return t


def passport_en():
    return [
        ('Topic and system type', f"{meta['title_en']}. Mobile application (PWA for iOS/Android and Android APK) with a cloud backend (Supabase)."),
        ('Problem and aim', f"In {f['context']['rescue_year']} rescuers carried out {f['context']['rescue_ops']} operations and rescued {f['context']['rescued']} people in the mountains of Almaty (Kazinform, 23.12.2025); hazard information and group arrangements are scattered across chats. Aim: one platform for crowdsourced hazards, live group coordination and an SOS that works with poor connectivity."),
        ('Hypothesis', 'Realtime delivery with a local outbox brings a hazard report, a member position and an SOS to the group in ≤ 5 s for 95 % of events (p95 ≤ 5 s), at least 5 times faster than polling every 30 s, and delivers ≥ 95 % of offline reports after reconnection.'),
        ('Main requirements with thresholds', 'R-05 report ≥ 95 % within 5 s; R-06 position ≥ 95 % within 5 s; R-07 separation ≥ 29/30 within 5 s, ≤ 1 false; R-08 SOS and cancel ≥ 95 % within 5 s, 3-s hold, call/SMS; R-09 offline ≥ 29/30 delivered; R-16 return escalation in two stages, once each.'),
        ('Architecture (briefly: components and links)', 'Phone (React PWA/APK: UI, risk index and separation detector, IndexedDB outbox, service worker, GPS) → HTTPS / WSS → Supabase (Auth, Data API + RPC, PostgreSQL + PostGIS + RLS, Realtime, pg_cron, Edge Functions, Storage) → Web Push; Vercel hosts the static app; external: map tiles, Open-Meteo, GSM 112/SMS.'),
        ('Solution (platform, algorithm, device)', 'Report lifecycle with TTL and reputation-weighted votes (confirmed at S ≥ 1, closed at S ≤ −2); separation rule (distance to leader > threshold or > 150 m off track); risk index R = 0.32W + 0.28H + 0.16D + 0.14G + 0.10L; two-stage escalation; SOS with 3-s hold, call 112 and SMS draft; smartphones (iOS/Android).'),
        ('Main result with a number', f"Report median {M1['median']} s, p95 {M1['p95']} s vs polling median {M1['base_median']} s ({M1['ratio']}× faster); positions p95 {M2['p95']} s; SOS p95 {M3['p95']} s; offline {M4['delivered']} delivered (p95 {M4['p95']} s); separation {M5['detected']}/{M5['n']}, {M5['false']} false; n = 30 each."),
        ('Readiness of the work, %', f"{rd['total']} % (weights of section 6 Г)."),
        ('Requirement statuses (met / partly / not checked)', f"{c.get('met', 0)} of {f['req']['total']} met (lab); partly: R-01 external e-mail, R-12 native Kazakh review; not checked: R-15 push on physical phones."),
        ('Limitations', f"Both clients on one computer, stable network; offline emulated in Chromium; simulated GPS; 30/30 offline → lower 95 % bound {M4['share_ci_low']} %; no field test and no user study yet."),
        ('Safety and ethics', 'GPS only with consent and only during a hike; medical card only during own SOS; 112 and SMS always started by the user; only synthetic data; field test only with written consent.'),
        ('What next', 'Field test on iPhone + Android; own SMTP; push on locked phones; native Kazakh review; pilot with participants; plagiarism check and AI declaration.'),
    ]


def passport_ru():
    return [
        ('Тема и тип системы', 'Мобильная платформа безопасности горного туризма на основе краудсорсинга и координации туристических групп (PWA для iOS/Android и Android-приложение с облачным сервером Supabase).'),
        ('Проблема и цель', f"В {f['context']['rescue_year']} году в горах Алматы проведено {f['context']['rescue_ops']} поисково-спасательных операций, спасено {f['context']['rescued']} человек (Kazinform, 23.12.2025); сведения об опасностях и договорённости группы разбросаны по чатам. Цель: одна платформа для отметок об опасностях, координации группы и SOS при слабой связи."),
        ('Гипотеза', 'Доставка через Realtime с локальной очередью доводит отметку об опасности, позицию участника и SOS до группы за ≤ 5 с в 95 % случаев (p95 ≤ 5 с), не менее чем в 5 раз быстрее опроса раз в 30 с, и доставляет ≥ 95 % отметок, созданных без сети.'),
        ('Главные требования с порогами', 'R-05 отметка ≥ 95 % за 5 с; R-06 позиция ≥ 95 % за 5 с; R-07 отставание ≥ 29/30 за 5 с, ≤ 1 ложного; R-08 SOS и отмена ≥ 95 % за 5 с, удержание 3 с, звонок/SMS; R-09 офлайн ≥ 29/30 доставлено; R-16 эскалация в два этапа, каждый один раз.'),
        ('Архитектура (компоненты и связи)', 'Телефон (React PWA/APK: интерфейс, индекс риска и детектор отставания, очередь IndexedDB, Service Worker, GPS) → HTTPS / WSS → Supabase (Auth, Data API + RPC, PostgreSQL + PostGIS + RLS, Realtime, pg_cron, Edge Functions) → Web Push; Vercel — статический хостинг; внешние: карты, Open-Meteo, сеть 112/SMS.'),
        ('Решение (платформа, алгоритм, устройство)', 'Жизненный цикл отметки со сроком жизни и голосами с весом репутации (подтверждение при S ≥ 1, закрытие при S ≤ −2); правило отставания (дальше порога от лидера или > 150 м от трека); индекс риска R = 0,32W + 0,28H + 0,16D + 0,14G + 0,10L; эскалация в два этапа; SOS с удержанием 3 с, звонок 112 и SMS.'),
        ('Главный результат с числом', f"Отметка: медиана {M1['median'].replace('.', ',')} с, p95 {M1['p95'].replace('.', ',')} с против {M1['base_median'].replace('.', ',')} с при опросе (в {M1['ratio'].replace('.', ',')} раза быстрее); позиции p95 {M2['p95'].replace('.', ',')} с; SOS p95 {M3['p95'].replace('.', ',')} с; без сети доставлено {M4['delivered']}; отставание {M5['detected']}/{M5['n']}, ложных {M5['false']}; по 30 повторов."),
        ('Готовность работы, %', f"{rd['total']} % (веса раздела 6 Г методички)."),
        ('Статусы требований (выполнено / частично / не проверено)', f"Выполнено {c.get('met', 0)} из {f['req']['total']} (в лабораторных условиях); частично: R-01 письмо на внешний ящик, R-12 вычитка казахского текста; не проверено: R-15 push на реальные телефоны."),
        ('Ограничения', f"Оба клиента на одном компьютере, стабильная сеть; офлайн эмулирован в Chromium; GPS смоделирован; при 30/30 нижняя граница 95 % ДИ — {M4['share_ci_low'].replace('.', ',')} %; полевой тест и исследование с людьми не проводились."),
        ('Безопасность и этика', 'GPS только с согласия и только во время похода; медкарта видна группе только при SOS автора; звонок 112 и SMS всегда запускает пользователь; только синтетические данные; полевой тест — только с письменным согласием.'),
        ('Что дальше', 'Полевой тест на iPhone и Android; свой SMTP; push на заблокированных телефонах; вычитка казахского текста; пилот с участниками; антиплагиат и декларация об ИИ.'),
    ]


def build(full=True):
    d = new()
    first = True
    if full:
        heading(d, 'Рабочий лист', True); first = False
        sub(d, 'А. Опись комплекта')
        grid(d, [['Материал', 'Формат / где хранится', 'Готово (да / нет)', 'Комментарий'],
                 ['Черновик диплома (≥ 70 %)', '.docx / .pdf: AlaTau_Diploma_Project_Report_Predefense', 'да', f"готовность {rd['total']} %"],
                 ['Схема архитектуры (в тексте, на слайде, отдельный файл)', 'architecture.png / .pdf; рисунок в разделе 1.7; слайд 6', 'да', ''],
                 ['Презентация (10 слайдов + запасные)', '.pptx / .pdf: AlaTau_presentation_predefence', 'да', '12 основных + 8 запасных'],
                 ['Паспорт проекта (1 лист A4)', 'Рабочий_лист_распечатать.pdf (EN и RU)', 'да', 'распечатать'],
                 ['Демонстрация и запасное видео', 'demo/: demo.mp4, crowdsourcing-live.mp4, AlaTau.apk', 'да', 'сайт + офлайн-демо'],
                 ['Матрица требований, тесты, журнал дефектов', 'evidence/*.xlsx; спецификация требований .docx', 'да', ''],
                 ['Отчёт антиплагиата, декларация об ИИ', 'Plagiarism_check.md, AI_Declaration.docx', 'частично', 'антиплагиат — команда'],
                 ['Согласия участников (если были люди)', 'Consent_Form.docx (шаблон)', '—', 'испытаний с людьми не было'],
                 ['Копия на втором носителе', '', '', TBF]], [4.6, 5.6, 2.2, 4.2])
        sub(d, 'Б. Структура презентации')
        grid(d, [['№', 'Слайд', 'Заголовок-вывод', 'Время', 'Готов'],
                 ['1', 'Титул', 'Development of a Mobile Platform for Mountain Tourism Safety…', '0,5 мин', 'да'],
                 ['2–3', 'Проблема и цель', f"{f['context']['rescued']} people rescued · Hazard information travels by chat…", '1 мин', 'да'],
                 ['4', 'Аналоги и новизна', 'Existing apps share routes or locations; AlaTau joins hazards and group control', '1 мин', 'да'],
                 ['5', 'Требования', f"{f['req']['total']} measurable requirements; five key ones…", '1 мин', 'да'],
                 ['6', 'Архитектура', 'Architecture: phone, static hosting and Supabase backend', '1,5 мин', 'да'],
                 ['7', 'Ключевое решение', 'Push delivery and three transparent rules…', '1,5 мин', 'да'],
                 ['8', 'Что сделано', f"Overall diploma project completion is {rd['total']} %", '1 мин', 'да'],
                 ['9', 'Проверка и результаты', f"A report reaches the group in {M1['median']} s, {M1['ratio']}× faster…", '1,5 мин', 'да'],
                 ['10', 'Ограничения', 'Main limitations: lab network, emulated offline mode, no field test yet', '0,5 мин', 'да'],
                 ['11–12', 'Вывод и план', 'Architecture and prototype are ready; next step is the field test', '0,5 мин', 'да']], [1.1, 3.0, 8.6, 1.8, 1.4])
        heading(d, 'Архитектура системы')
        grid(d, [['Схема приложена (файл, номер рисунка в дипломе)', 'architecture.png / architecture.pdf; рисунок в разделе 1.7 отчёта; слайд 6 презентации'],
                 ['Компоненты и их назначение (список)', 'Телефон: интерфейс (карта, группа, SOS, маршруты, профиль, /admin), логика безопасности (risk.js, separation.js, hazards.js), офлайн-слой (Service Worker, очередь IndexedDB), SOS и датчики. Vercel: статический хостинг. Supabase: Auth, Data API + RPC, PostgreSQL + PostGIS + RLS, Realtime, pg_cron, Edge Functions (notify, weather, guide), Storage.'],
                 ['Связи и потоки данных (что передаётся, по какому каналу или протоколу)', 'HTTPS: оболочка приложения; REST/RPC с JWT — отметки, голоса, группы, позиции, SOS; фото; прогноз. WSS: события Realtime участникам группы. Web Push (VAPID) через push-сервисы. HTTPS: тайлы карты, Open-Meteo. GSM: звонок 112 и SMS — действием пользователя.'],
                 ['Технологии, платформы, оборудование (версии)', f"React {f['versions']['react']}, Vite {f['versions']['vite']}, MapLibre GL {f['versions']['maplibre-gl']}, supabase-js {f['versions']['@supabase/supabase-js']}, Capacitor {f['versions']['@capacitor/core']}, vite-plugin-pwa {f['versions']['vite-plugin-pwa']}, Node.js {f['versions']['node']}; Supabase Free (PostgreSQL + PostGIS), Vercel Hobby; смартфоны iOS/Android."],
                 ['Где работает каждый компонент (устройство, телефон, сервер, облако)', 'Телефон (PWA в браузере или APK на Android); CDN Vercel; облако Supabase (регион ap-south-1); внешние сервисы в своих облаках; мобильная сеть.'],
                 ['Границы системы: что внутри, что внешнее (сервисы, пользователи)', 'Внутри: клиент, хостинг, проект Supabase. Снаружи: тайлы карты, Open-Meteo, push-сервисы, мобильная сеть, служба 112, официальная регистрация (Almaty Hike), пользователи.'],
                 ['Безопасность, приватность и отказы (потеря связи, сбой компонента)', 'RLS на каждой таблице; GPS только во время похода, скрыт через 15 мин; медкарта только при SOS; секреты только на сервере. Нет сети → очередь с видимым статусом; сервер недоступен → повтор с задержкой; нет прогноза → кэш с датой, без зелёного уровня; приложение закрыто → эскалация на сервере.']],
             [5.4, 11.2], header=False, label_col=True, size=8.5)
        sub(d, 'Требование → компонент → проверка')
        grid(d, [['Требование (R-…)', 'Компонент архитектуры', 'Как проверяется (тест T-…)']] +
             [[f"{r['id']} {r['name']}", r['component'], r['tests'] + (f"; {k.replace('M', 'M-')}" if (k := next((a for a, b in f['m_map'].items() if b == r['id']), None)) else '')] for r in f['requirements']],
             [5.4, 6.2, 5.0], size=8)
        heading(d, 'Г. Готовность работы: оценка 70 %')
        grid(d, [['Раздел', 'Вес, %', 'Готовность раздела, %', 'Вклад, %']] +
             [[n_, s_['weight'], s_['ready'], s_['contrib'].replace('.', ',')] for n_, s_ in zip(
                 ['Введение (актуальность, цель, задачи, гипотеза)', 'Обзор источников, аналоги, новизна', 'Требования (SRS) и архитектура системы', 'Методика, платформы, среда, этика',
                  'Реализация: алгоритм, прототип, код', 'Проверка и результаты', 'Заключение', 'Список источников, приложения, оформление'], rd['sections'])] +
             [['Итого', 100, '', rd['total_exact'].replace('.', ',')]], [8.0, 2.4, 3.4, 2.8])
        sub(d, '')
        grid(d, [['Общая готовность работы (сумма вкладов), %', f"{rd['total']} %"],
                 ['Если меньше 70 %: что и к какому сроку вы допишете', 'Не требуется (≥ 70 %). До защиты: полевой тест, SMTP, push на телефонах, вычитка казахского текста, пилот — сроки ' + TBF]],
             [8.0, 8.6], header=False, label_col=True)
    for title_, rows in [('Project passport', passport_en()), ('Паспорт проекта', passport_ru())]:
        heading(d, title_, first); first = False
        grid(d, [list(r) for r in rows], [5.0, 11.6], header=False, label_col=True, size=8.5)
    if full:
        heading(d, 'Е. Подготовка к вопросам')
        grid(d, [['Вопрос комиссии', 'Мой короткий ответ (вывод, затем довод с числом)'],
                 ['Почему эта тема, в чём актуальность?', f"Горы у Алматы опасны и популярны: в {f['context']['rescue_year']} году {f['context']['rescue_ops']} спасательных операций и {f['context']['rescued']} спасённых (Kazinform); сведения об опасностях разбросаны по чатам."],
                 ['В чём новизна (по результатам поиска)?', 'Сочетание для одной группы на одном маршруте: отметки с TTL и взвешенными голосами + живая карта группы с предупреждениями + эскалация пропуска возвращения + SOS без интернета; ни один из четырёх аналогов не документирует всё вместе.'],
                 ['Почему такая архитектура и что будет при отказе компонента?', f"Push (Realtime) вместо опроса и офлайн-очередь: медиана {M1['median']} с против {M1['base_median']} с; без сети действия ждут в очереди ({M4['delivered']} доставлено), звонок и SMS доступны всегда; эскалация идёт на сервере."],
                 ['Почему выбран этот алгоритм, платформа, устройство?', 'Прозрачные формулы — нет данных о происшествиях для обучения модели; PWA + Capacitor — установка без магазинов на iOS и Android из одного кода; Supabase — PostGIS, RLS и Realtime бесплатно.'],
                 ['Как вы проверили, что это работает?', f"{f['tests']['passed']} из {f['tests']['total']} приёмочных сценариев и 7 измерений по 30 повторов на рабочем сервере; SQL-тесты эскалации и модерации."],
                 ['Что не получилось или не проверено, и что допишете до защиты?', 'Письмо на внешний ящик (R-01), вычитка казахского (R-12), push на реальные телефоны (R-15); полевой тест и пилот с людьми.'],
                 ['Что сделано самостоятельно, что взято готовым, где использовали ИИ?', 'Код писал ИИ-агент GPT-6.3 Astra (Codex) по нашим заданиям; текст готовил Claude; готовые библиотеки и Supabase; требования, приёмка и проверка — команда. ' + TBF]],
             [5.4, 11.2], size=8.5)
        sub(d, 'Моё самое слабое место и что я с ним сделаю')
        grid(d, [['Слабое место', 'Все задержки измерены с одного компьютера при стабильной сети, а не на телефонах в горах. Действие: полевой тест на двух телефонах по FIELD_TEST.md до итоговой защиты. ' + TBF]], [5.4, 11.2], header=False, label_col=True)
        heading(d, 'Ж. Чек-лист накануне предзащиты')
        grid(d, [['Пункт', 'Да', 'Нет']] + [[x, '', ''] for x in [
            'Готовность работы не менее 70 %, таблица готовности заполнена', 'Схема архитектуры есть в тексте, на слайде и отдельным файлом', 'Доклад прогнан вслух по таймеру: не более 10 минут',
            'Слайды соответствуют структуре из пункта Б; числа совпадают с текстом', 'Демонстрация проверена; запасное видео и скриншоты готовы', 'Устройства заряжены, кабели и крепления с собой',
            'Антиплагиат пройден, декларация об ИИ заполнена', 'Все источники существуют и оформлены единообразно', 'Файлы скопированы на второй носитель']], [13.0, 1.8, 1.8])
        sub(d, '')
        grid(d, [['Использовали ли ИИ-ассистента? Для чего', 'Да. GPT-6.3 Astra (OpenAI Codex) — код приложения, тесты, скрипты измерений, документы репозитория; Claude (Anthropic) — черновик текста, презентация, рабочий лист, паспорт, проверка источников. Подробно: AI_Declaration.docx.'],
                 ['Что вы проверили вручную (числа, тесты, источники)', 'Автоматически: все числа сверены с facts.json, все 48 источников проверены (DOI/URL, браузер). Вручную командой: ' + TBF]],
             [5.4, 11.2], header=False, label_col=True)
    return d


out = TH / 'output'
for full, name in [(True, 'Рабочий_лист_дипломка_заполнено.docx'), (False, 'Рабочий_лист_распечатать.docx')]:
    build(full).save(out / name)
    print('saved', name)
