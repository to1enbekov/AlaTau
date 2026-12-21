"""Defence speech (RU, with EN version), Q&A preparation and demo plan → output/Speech_Defence.docx and .md."""
import json, pathlib
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from speech import speech, questions

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
RU, EN = speech(f)
Q = questions(f)
SLIDES = ['Титульный слайд', 'Цель и задачи', 'Студенты в группе', 'Актуальность', 'Объект, предмет, гипотеза', 'Аналоги и новизна',
          'Роли и функции (use case)', 'Архитектура системы', 'Ключевые алгоритмы', 'Результаты: доставка событий', 'Результаты: приложение',
          'Результаты: тестирование', 'Разработанные предложения', 'Ожидаемый эффект', 'Выводы', 'Благодарим за внимание']
N, S, A, T = 'Kanatbek Nurdos', 'Yeldossuly Suleimen', 'Tajibayev Assylbek', 'Tazhgaliyev Tair'
# slide owner = the person whose area the slide is about
SPEAKERS = [N, N, N, N, T, N, T, S, S, S, A, T, A, A, T, N]
st, mt = f['stats'], f['m']
ROLES = [
    (N, 'Руководство, литература и методика', 'Lead, literature and methodology',
     f"распределение работы; обзор литературы ({f['sources']['ok']} проверенных источников) и анализ аналогов; методика измерений и план данных; сборка пояснительной записки, презентации и декларации об ИИ",
     f"work split; literature review ({f['sources']['ok']} verified sources) and analysis of analogues; measurement methodology and data plan; assembly of the report, presentation and AI declaration",
     'актуальность и новизна; аналоги; методика замеров (30 повторов, медиана, p95, доверительный интервал); использование ИИ; план до итоговой защиты',
     'relevance and novelty; analogues; measurement method (30 repetitions, median, p95, confidence interval); use of AI; plan before the final defence'),
    (S, 'Backend: база данных и интеграции', 'Backend, database and integrations',
     f"Supabase: {st['tables']} таблиц, {st['migrations']} миграций, {st['policies']} политик RLS; RPC-функции отметок, голосов, модерации и походов; Realtime; pg_cron (срок жизни отметок и эскалация); {st['edge_functions']} Edge Functions ({st['edge_function_names']})",
     f"Supabase: {st['tables']} tables, {st['migrations']} migrations, {st['policies']} RLS policies; RPC functions for reports, votes, moderation and hikes; Realtime; pg_cron (report expiry and escalation); {st['edge_functions']} Edge Functions ({st['edge_function_names']})",
     'архитектура и отказ компонентов; WebSocket и REST; безопасность (JWT, RLS, секреты, лимиты); формула голосов; эскалация; доставка за ' + str(mt['M1']['median']).replace('.', ',') + ' с',
     f"architecture and component failures; WebSocket vs REST; security (JWT, RLS, secrets, limits); vote formula; escalation; delivery in {mt['M1']['median']} s"),
    (A, 'Мобильный интерфейс и взаимодействие', 'Mobile front end and interactions',
     'React-приложение (SPA): карта MapLibre с 3D-рельефом, отметка об опасности, экран группы, SOS с координатами, маршруты и индекс риска; офлайн-очередь IndexedDB; PWA и APK (Capacitor); демо-режим',
     'React SPA: MapLibre map with 3D relief, hazard report, group screen, SOS with coordinates, routes and risk index; IndexedDB offline queue; PWA and APK (Capacitor); demo mode',
     'почему PWA, а не нативное приложение; работа без сети; детектор отставания на телефоне; доступность интерфейса; установка; живое демо',
     'why PWA and not native; offline operation; separation detector on the phone; accessibility; installation; live demo'),
    (T, 'Требования, тесты и инструменты исследования', 'Requirements, tests and study instruments',
     f"спецификация из {f['req']['total']} требований (ISO/IEC/IEEE 29148) и матрица трассировки; {f['tests']['total']} приёмочных сценария; журнал дефектов (всего {f['defects']['total']}); форма согласия и протокол полевого теста",
     f"specification of {f['req']['total']} requirements (ISO/IEC/IEEE 29148) and traceability matrix; {f['tests']['total']} acceptance scenarios; log of {f['defects']['total']} defects; consent form and field-test protocol",
     'откуда порог 5 с; как проверяли; статусы требований; что не проверено и почему; индекс риска — не вероятность; ограничения',
     'where the 5-s threshold comes from; how it was verified; requirement statuses; what is not verified and why; the risk index is not a probability; limitations'),
]
ORDER_RU = ['Кто открывает: Kanatbek Nurdos (слайды 1–4, 6), затем Tazhgaliyev Tair (5, 7), Yeldossuly Suleimen (8–10), Tajibayev Assylbek (11 и живое демо), Tair (12), Assylbek (13–14), Tair (15), Nurdos закрывает (16).',
            'На вопросы отвечает тот, чья это зона (таблица выше). Nurdos как руководитель распределяет вопросы: «На этот вопрос ответит …».',
            'Если отвечающий запнулся — коллега дополняет одной фразой, не перебивая. Не знаете — честно: «Это не проверено, это в плане до итоговой защиты».',
            'Код писал ИИ-агент по нашим заданиям — каждый должен уметь объяснить свою часть: что она делает, почему так и как проверена.']
ORDER_EN = ['Kanatbek Nurdos opens (slides 1–4, 6), then Tazhgaliyev Tair (5, 7), Yeldossuly Suleimen (8–10), Tajibayev Assylbek (11 and the live demo), Tair (12), Assylbek (13–14), Tair (15), and Nurdos closes (16).',
            'Questions are answered by the owner of the area (table above). Nurdos, as the lead, hands them over: "This question will be answered by …".',
            'If someone stalls, a colleague adds one sentence without interrupting. If you do not know, say honestly: "This is not verified yet; it is planned before the final defence."',
            'The code was written by an AI agent following our tasks, so everyone must be able to explain their part: what it does, why it is built this way and how it was verified.']


def slides_of(name):
    return ', '.join(str(i + 1) for i, x in enumerate(SPEAKERS) if x == name)
DEMO = ['До защиты: открыть сайт и офлайн-демо на ноутбуке, войти на телефоне и ноутбуке в один поход, проверить интернет; держать видео из папки demo открытым во второй вкладке.',
        'Сценарий (1–2 минуты): на телефоне — «Отметка» → тип «Камнепад» → серьёзность → «Отправить».',
        'На ноутбуке отметка появляется на карте без обновления страницы (≈ 1 с) — это и есть измерение M-1.',
        'Если есть время: включить режим полёта на телефоне, создать отметку — она в очереди «ожидает отправки»; выключить режим полёта — отметка уходит.',
        'Если интернет не работает: Профиль → «Демо» — офлайн-симуляция группы из 4 человек (отставание, камнепад, SOS) или видео.',
        'SOS по-настоящему не отправлять и 112 не звонить — показать экран и объяснить.']


def md():
    out = ['# Речь на предзащите — AlaTau', '', f"Регламент ≈ 10 минут (16 слайдов + запасные). Все числа взяты из facts.json. Каждый рассказывает свою зону ответственности.", '',
           '## Кто за что отвечает и как защищаемся', '', '| Студент | Зона ответственности | Что сделано в этой зоне | Слайды | Отвечает на вопросы |', '|---|---|---|---|---|']
    out += [f"| {n} | {r} | {d} | {slides_of(n)} | {q} |" for n, r, _, d, _, q, _ in ROLES]
    out += [''] + [f"- {x}" for x in ORDER_RU] + ['']
    for i, ((t, text), title) in enumerate(zip(RU, SLIDES)):
        out += [f"## Слайд {i + 1}. {title} · {t} · {SPEAKERS[i]}", '', text, '']
    out += ['# Демонстрация', ''] + [f"{i + 1}. {d}" for i, d in enumerate(DEMO)] + ['', '# Вопросы комиссии — готовые ответы', '']
    for q, a in Q:
        out += [f"**{q}**", '', a, '']
    out += ['# Speech in English (if the committee asks)', '']
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES)):
        out += [f"**Slide {i + 1}** ({t}). {text}", '']
    (TH / 'output' / 'Speech_Defence.md').write_text('\n'.join(out), encoding='utf-8')


def docx():
    d = Document()
    st = d.styles['Normal']; st.font.name = 'Times New Roman'; st.font.size = Pt(14)
    for s in d.sections:
        s.left_margin = s.right_margin = Cm(2); s.top_margin = s.bottom_margin = Cm(1.8)
    d.add_heading('Речь на предзащите дипломного проекта AlaTau', 0)
    d.add_paragraph('Регламент ≈ 10 минут. Говорить спокойно, смотреть на комиссию, слайд — опора, а не текст для чтения. Каждый рассказывает свою зону ответственности.').italic = True
    d.add_heading('Кто за что отвечает и как защищаемся', 1)
    tb = d.add_table(rows=1, cols=5); tb.style = 'Table Grid'
    for c, h in zip(tb.rows[0].cells, ['Студент', 'Зона', 'Что сделано', 'Слайды', 'Вопросы']):
        c.text = h; c.paragraphs[0].runs[0].bold = True
    for n, r, _, dd, _, q, _ in ROLES:
        for c, v in zip(tb.add_row().cells, [n, r, dd, slides_of(n), q]):
            c.text = v
    for row in tb.rows:
        for c in row.cells:
            for pp in c.paragraphs:
                for rr in pp.runs: rr.font.size = Pt(10.5)
    for x in ORDER_RU:
        d.add_paragraph(x, style='List Bullet')
    d.add_page_break()
    for i, ((t, text), title) in enumerate(zip(RU, SLIDES)):
        h = d.add_heading(f"Слайд {i + 1}. {title}", 2)
        p = d.add_paragraph(); r = p.add_run(f"{t} · {SPEAKERS[i]}"); r.italic = True; r.font.size = Pt(11); r.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
        d.add_paragraph(text)
    d.add_page_break(); d.add_heading('Демонстрация (одна сцена + запасной вариант)', 1)
    for x in DEMO:
        d.add_paragraph(x, style='List Number')
    d.add_page_break(); d.add_heading('Вопросы комиссии — готовые ответы', 1)
    for q, a in Q:
        p = d.add_paragraph(); p.add_run(q).bold = True
        d.add_paragraph(a)
    d.add_page_break(); d.add_heading('Speech in English', 1)
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES)):
        p = d.add_paragraph(); p.add_run(f"Slide {i + 1} ({t}). ").bold = True; p.add_run(text)
    d.save(TH / 'output' / 'Speech_Defence.docx')


md(); docx()
words = sum(len(t.split()) for _, t in RU)
print('speech saved,', words, 'words RU (~', round(words / 120, 1), 'min at 120 wpm)')

# ---- English version: Speech_Defence_EN.docx / .md
from speech import questions_en
QE = questions_en(f)
SLIDES_EN = ['Title', 'Aim and objectives', 'Students in the team', 'Relevance', 'Object, subject, hypothesis', 'Analogues and novelty',
             'Roles and functions (use case)', 'System architecture', 'Key algorithms', 'Results: delivery of events', 'Results: the application',
             'Results: testing', 'Developed solution', 'Expected effect', 'Conclusions', 'Thank you']
DEMO_EN = ['Before the defence: open the site and the offline demo on the laptop, sign in on the phone and the laptop to the same hike, check the internet; keep the video from the demo folder open in a second tab.',
           'Scenario (1–2 minutes): on the phone tap "Report" → type "Rockfall" → severity → "Send".',
           'On the laptop the report appears on the map without a page refresh (about 1 s) — this is exactly measurement M-1.',
           'If time allows: switch the phone to airplane mode and create a report — it waits in the queue as "waiting to send"; switch airplane mode off — the report is sent.',
           'If the internet does not work: Profile → "Demo" — an offline simulation of a group of four (separation, rockfall, SOS), or the video.',
           'Do not send a real SOS and do not call 112 — show the screen and explain it.']


def md_en():
    out = ['# Pre-defence speech — AlaTau (English)', '', 'About 10 minutes (16 slides + backup). All numbers come from facts.json. Everyone presents their own area.', '',
           '## Who is responsible for what, and how we defend', '', '| Student | Area | What was done in this area | Slides | Answers questions on |', '|---|---|---|---|---|']
    out += [f"| {n} | {r} | {d} | {slides_of(n)} | {q} |" for n, _, r, _, d, _, q in ROLES]
    out += [''] + [f"- {x}" for x in ORDER_EN] + ['']
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES_EN)):
        out += [f"## Slide {i + 1}. {title} · {t} · {SPEAKERS[i]}", '', text, '']
    out += ['# Demonstration', ''] + [f"{i + 1}. {d}" for i, d in enumerate(DEMO_EN)] + ['', '# Committee questions — prepared answers', '']
    for q, a in QE:
        out += [f"**{q}**", '', a, '']
    (TH / 'output' / 'Speech_Defence_EN.md').write_text('\n'.join(out), encoding='utf-8')


def docx_en():
    d = Document()
    st = d.styles['Normal']; st.font.name = 'Times New Roman'; st.font.size = Pt(14)
    for s in d.sections:
        s.left_margin = s.right_margin = Cm(2); s.top_margin = s.bottom_margin = Cm(1.8)
    d.add_heading('AlaTau diploma project — pre-defence speech', 0)
    d.add_paragraph('About 10 minutes. Speak calmly and look at the committee; the slide is a prompt, not a text to read. Everyone presents their own area.').italic = True
    d.add_heading('Who is responsible for what, and how we defend', 1)
    tb = d.add_table(rows=1, cols=5); tb.style = 'Table Grid'
    for c, h in zip(tb.rows[0].cells, ['Student', 'Area', 'What was done', 'Slides', 'Questions']):
        c.text = h; c.paragraphs[0].runs[0].bold = True
    for n, _, r, _, dd, _, q in ROLES:
        for c, v in zip(tb.add_row().cells, [n, r, dd, slides_of(n), q]):
            c.text = v
    for row in tb.rows:
        for c in row.cells:
            for pp in c.paragraphs:
                for rr in pp.runs: rr.font.size = Pt(10.5)
    for x in ORDER_EN:
        d.add_paragraph(x, style='List Bullet')
    d.add_page_break()
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES_EN)):
        d.add_heading(f"Slide {i + 1}. {title}", 2)
        p = d.add_paragraph(); r = p.add_run(f"{t} · {SPEAKERS[i]}"); r.italic = True; r.font.size = Pt(11); r.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
        d.add_paragraph(text)
    d.add_page_break(); d.add_heading('Demonstration (one scenario + backup)', 1)
    for x in DEMO_EN:
        d.add_paragraph(x, style='List Number')
    d.add_page_break(); d.add_heading('Committee questions — prepared answers', 1)
    for q, a in QE:
        p = d.add_paragraph(); p.add_run(q).bold = True
        d.add_paragraph(a)
    d.save(TH / 'output' / 'Speech_Defence_EN.docx')


md_en(); docx_en()
w = sum(len(t.split()) for _, t in EN)
print('EN speech saved,', w, 'words (~', round(w / 135, 1), 'min at 135 wpm)')
