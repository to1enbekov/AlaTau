"""Pre-defence presentation on the department's official template
(OneDrive_1_21.12.2026.zip → Окончательный_Шаблон_презентации_диплома.pptx).
Slide order and geometry follow the template; RU is the main deck, EN is generated from the same code.
All numbers come from facts.json; speaker notes come from speech.py."""
import json, pathlib, sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from speech import speech

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
m, meta, rd, ctx = f['m'], f['meta'], f['readiness'], f['context']
M1, M2, M3, M4, M5, M6, M7 = (m[k] for k in ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'])
C = lambda h: RGBColor.from_string(h)
RED, BLUE, NAVY, TEAL, AMBER, INK, MUTED, LINE, BG, WHITE, GREEN, DRED, PALE = (C('920000'), C('2563EB'), C('1B2A4A'), C('0891B2'), C('F59E0B'),
    C('1E293B'), C('64748B'), C('CBD5E1'), C('F8FAFC'), C('FFFFFF'), C('16A34A'), C('C00000'), C('EFF6FF'))
SANS, SERIF = 'Calibri', 'Times New Roman'
LOGO = str(TH / 'templates' / 'iitu_logo_official.png')
SPEECH_RU, SPEECH_EN = speech(f)
cnt = f['req']['counts']


def build(lang):
    L = (lambda r, e: r) if lang == 'ru' else (lambda r, e: e)
    num_ = (lambda x: str(x).replace('.', ',')) if lang == 'ru' else str
    notes = SPEECH_RU if lang == 'ru' else SPEECH_EN
    prs = Presentation(str(TH / 'templates' / 'iitu_official_pres_template.pptx'))
    LAY = prs.slide_layouts[0]
    k = [0]

    def shape(s, x, y, w, h, fill=None, line=None, kind=MSO_SHAPE.RECTANGLE, lw=1.0):
        sh = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
        if fill is None:
            sh.fill.background()
        else:
            sh.fill.solid(); sh.fill.fore_color.rgb = fill
        if line is None:
            sh.line.fill.background()
        else:
            sh.line.color.rgb = line; sh.line.width = Pt(lw)
        sh.shadow.inherit = False
        return sh

    def text(s, x, y, w, h, parts, size=12, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, font=SANS, italic=False, space=3):
        tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
        tf.margin_left = tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = Inches(0.02)
        for i, para in enumerate([parts] if isinstance(parts, str) else parts):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.alignment = align; p.space_after = Pt(space)
            for r in (para if isinstance(para, list) else [(para, {})]):
                if isinstance(r, str):
                    r = (r, {})
                run = p.add_run(); run.text = r[0]; ft = run.font
                ft.name = r[1].get('font', font); ft.size = Pt(r[1].get('size', size)); ft.bold = r[1].get('bold', bold)
                ft.italic = r[1].get('italic', italic); ft.color.rgb = r[1].get('color', color)
        return tb

    def slide(title):
        s = prs.slides.add_slide(LAY)
        s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
        shape(s, 0, 0, 10, 0.75, RED); shape(s, 0, 0.75, 10, 0.04, BLUE)
        text(s, 0.4, 0, 9.2, 0.75, title, 20, WHITE, True, anchor=MSO_ANCHOR.MIDDLE)
        s.notes_slide.notes_text_frame.text = notes[k[0]][1] if k[0] < len(notes) else ''
        k[0] += 1
        text(s, 9.3, 5.3, 0.6, 0.25, str(k[0]), 10, MUTED, align=PP_ALIGN.RIGHT)
        return s

    def card(s, x, y, w, h, head=None, col=BLUE, hh=0.5, hs=13):
        shape(s, x, y, w, h, WHITE, LINE)
        if head:
            shape(s, x, y, w, hh, col)
            text(s, x, y, w, hh, head, hs, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)

    def circle(s, x, y, n, col=AMBER, d=0.32, size=11):
        shape(s, x, y, d, d, col, kind=MSO_SHAPE.OVAL)
        text(s, x, y, d, d, str(n), size, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)

    def pic(s, path, x, y, w=None, h=None):
        return s.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w) if w else None, Inches(h) if h else None)

    def table(s, x, y, w, rows, widths, size=11, rh=0.34, colour=None):
        t = s.shapes.add_table(len(rows), len(rows[0]), Inches(x), Inches(y), Inches(w), Inches(rh * len(rows))).table
        for j, wd in enumerate(widths):
            t.columns[j].width = Inches(wd)
        for i, row in enumerate(rows):
            for j, v in enumerate(row):
                cl = t.cell(i, j); cl.text = str(v); cl.fill.solid(); cl.fill.fore_color.rgb = NAVY if i == 0 else (WHITE if i % 2 else PALE)
                cl.margin_top = cl.margin_bottom = Inches(0.03)
                for pp in cl.text_frame.paragraphs:
                    for r in pp.runs:
                        r.font.size = Pt(size); r.font.name = SANS; r.font.bold = i == 0
                        r.font.color.rgb = WHITE if i == 0 else ((colour or {}).get(v, INK) if j == len(row) - 1 else INK)

    def keybar(s, label, body, y=4.45, h=0.8):
        shape(s, 0.3, y, 9.4, h, RED)
        text(s, 0.5, y, 2.0, h, label, 13, WHITE, True, anchor=MSO_ANCHOR.MIDDLE)
        text(s, 2.4, y, 7.1, h, body, 12, WHITE, anchor=MSO_ANCHOR.MIDDLE)

    team = [t['full'] for t in f['team']]
    # 1 title (template slide 1)
    s = prs.slides.add_slide(LAY)
    shape(s, 0, 4.88, 10, 0.75, RED)
    pic(s, LOGO, 0.25, 0.12, h=0.85)
    text(s, 1.6, 0.42, 7.0, 0.62, [L('КОМПЬЮТЕРНЫЕ ТЕХНОЛОГИИ И КИБЕРБЕЗОПАСНОСТЬ', 'COMPUTER TECHNOLOGIES AND CYBERSECURITY'), L('Компьютерная инженерия', 'Computer Engineering')], 12, INK, font=SERIF, align=PP_ALIGN.CENTER, space=0)
    ln = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(1.5), Inches(1.05), Inches(8.5), Inches(1.05)); ln.line.color.rgb = INK; ln.line.width = Pt(0.75)
    text(s, 2.5, 1.2, 5.0, 0.45, L('ДИПЛОМНЫЙ ПРОЕКТ', 'DIPLOMA PROJECT'), 18, DRED, True, PP_ALIGN.CENTER, font=SERIF)
    text(s, 1.2, 1.75, 7.6, 1.5, L(meta['title_ru'], meta['title_en']), 20, INK, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
    text(s, 0.43, 3.35, 7.4, 1.45, [[(L('Студенты: ', 'Students: '), {'bold': True}), (', '.join(team) + ', ' + meta['group'], {})],
                                    [(L('Научный руководитель: ', 'Research advisor: '), {'bold': True}), (meta['advisor'] + L(', [учёная степень, должность]', ', [degree, position]'), {})],
                                    [(L('Специальность: ', 'Specialization: '), {'bold': True}), ('6B06110 Software Engineering', {})]], 12, INK, space=5)
    pic(s, f['shots']['map'], 8.5, 2.9, h=1.9)
    text(s, 3.9, 5.02, 2.2, 0.34, L('Алматы, 2026', 'Almaty, 2026'), 14, WHITE, align=PP_ALIGN.CENTER, font=SERIF)
    s.notes_slide.notes_text_frame.text = notes[0][1]; k[0] = 1

    # 2 goal and tasks (template slide 2)
    s = slide(L('Цель и задачи исследования', 'Aim and objectives'))
    shape(s, 0.3, 0.92, 9.4, 0.85, RED)
    text(s, 0.5, 0.92, 1.0, 0.85, L('ЦЕЛЬ:', 'AIM:'), 14, WHITE, True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.35, 0.92, 8.2, 0.85, L('Разработать и проверить мобильную платформу, которая объединяет краудсорсинговые отметки об опасностях, координацию туристической группы и SOS, работающий при слабой связи.',
                                       'To develop and verify a mobile platform that joins crowdsourced hazard reports, coordination of a hiking group and an SOS that works with poor connectivity.'), 13, WHITE, anchor=MSO_ANCHOR.MIDDLE)
    tasks = [(L('Анализ', 'Analysis'), L('Изучить источники и аналоги, выявить пробел', 'Review sources and analogues, find the gap')),
             (L('Требования', 'Requirements'), L(f"Составить SRS из {f['req']['total']} требований с порогами (ISO/IEC/IEEE 29148)", f"Specify {f['req']['total']} measurable requirements (ISO/IEC/IEEE 29148)")),
             (L('Архитектура', 'Architecture'), L('Спроектировать архитектуру, данные и правила доступа', 'Design the architecture, data model and access rules')),
             (L('Реализация', 'Implementation'), L('Реализовать отметки, координацию группы, SOS и офлайн-очередь', 'Implement reports, group coordination, SOS and the offline queue')),
             (L('Индекс риска', 'Risk index'), L('Разработать прозрачный индекс риска маршрута на дату', 'Design a transparent risk index for a route and date')),
             (L('Проверка', 'Verification'), L('Проверить тестами и замерами с повторами против baseline', 'Verify with tests and repeated measurements against a baseline'))]
    for i, (h, t_) in enumerate(tasks):
        x = 0.3 if i % 2 == 0 else 5.15; y = 1.95 + (i // 2) * 1.12
        shape(s, x, y, 4.6, 1.0, WHITE, LINE); shape(s, x, y, 0.06, 1.0, BLUE)
        circle(s, x + 0.14, y + 0.12, i + 1, DRED, 0.38, 12)
        text(s, x + 0.62, y + 0.1, 3.88, 0.28, L('Задача ', 'Objective ') + str(i + 1) + ' · ' + h, 12, INK, True)
        text(s, x + 0.62, y + 0.38, 3.88, 0.55, t_, 11.5, MUTED)

    # 3 team (template slide 3)
    s = slide(L('Студенты в группе:', 'Students in the team:'))
    roles = [L('Руководство, литература и методика', 'Lead, literature and methodology'), L('Backend: база данных, RLS, RPC, Edge Functions', 'Backend: database, RLS, RPC, Edge Functions'),
             L('Frontend: карта, группа, SOS, офлайн, PWA/APK', 'Frontend: map, group, SOS, offline, PWA/APK'), L('Требования (SRS), тесты, протокол полевого теста', 'Requirements (SRS), tests, field-test protocol')]
    cols = [NAVY, BLUE, TEAL, AMBER]
    for i, (nm, rl) in enumerate(zip(team, roles)):
        x = 0.28 + i * 2.38
        card(s, x, 1.0, 2.2, 3.8)
        shape(s, x, 1.0, 2.2, 0.6, cols[i]); text(s, x, 1.0, 2.2, 0.6, f'0{i + 1}', 20, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
        shape(s, x + 0.45, 1.72, 1.3, 1.6, C('E2E8F0'))
        text(s, x + 0.45, 1.72, 1.3, 1.6, L('Фото 3×4', 'Photo 3×4'), 11, MUTED, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, italic=True)
        text(s, x + 0.1, 3.45, 2.0, 1.3, [[(nm, {'bold': True, 'size': 12})], [(rl, {'size': 11, 'color': MUTED})]], 11, INK, align=PP_ALIGN.CENTER, space=3)
    text(s, 0.3, 5.0, 9.4, 0.4, L('Роли по отчёту о 30 % готовности — команда подтверждает и добавляет фото.', 'Roles as in the 30 % report — the team confirms them and adds photos.'), 11, MUTED, italic=True)

    # 4 relevance (template slide 4)
    s = slide(L('Актуальность темы исследования', 'Relevance of the topic'))
    card(s, 0.3, 1.0, 4.45, 3.9, L('Проблема исследования', 'Research problem'), BLUE)
    text(s, 0.5, 1.6, 4.05, 3.2, [L('Сведения о свежих опасностях (камнепад, вода на переправе, гроза) остаются в личных чатах и теряют дату.', 'Fresh hazards (rockfall, high water, storms) stay in personal chats and lose their date.'),
                                  L('Лидер не видит, что участник отстал или сошёл с маршрута; пропуск времени возвращения замечают поздно.', 'The leader does not see that a member fell behind; a missed return is noticed late.'),
                                  L('Во многих долинах нет мобильного интернета.', 'Many valleys have no mobile data.')], 12.5, INK, space=8)
    card(s, 5.2, 1.0, 4.45, 3.9, L('Почему это важно', 'Why it matters'), NAVY)
    pts = [(L('Теоретическая значимость', 'Theoretical significance'), L('Нет решений, сочетающих краудсорсинг опасностей и контроль одной группы (раздел 1.3).', 'No solution combines crowdsourced hazards with control of one group (Section 1.3).')),
           (L('Практическая потребность', 'Practical need'), L(f"{ctx['rescue_ops']} спасательных операций и {ctx['rescued']} спасённых в горах Алматы в {ctx['rescue_year']} г. (Kazinform, 23.12.2025).", f"{ctx['rescue_ops']} rescue operations and {ctx['rescued']} people rescued in the mountains of Almaty in {ctx['rescue_year']} (Kazinform).")),
           (L('Актуальность сейчас', 'Timeliness'), L(f"Иле-Алатау: {num_('945.9')} тыс. посетителей в {ctx['park_visits_year']} г.; с октября 2026 — регистрация Almaty Hike, но без помощи на тропе.", f"Ile-Alatau: 945.9 thousand visitors in {ctx['park_visits_year']}; Almaty Hike registers plans since Oct 2026 but gives no help on the trail."))]
    for i, (h, t_) in enumerate(pts):
        y = 1.62 + i * 1.1
        circle(s, 5.35, y + 0.02, i + 1)
        text(s, 5.78, y, 3.7, 0.26, h, 12, INK, True)
        text(s, 5.78, y + 0.27, 3.7, 0.75, t_, 11, MUTED)

    # 5 object / subject (template slide 5) + hypothesis
    s = slide(L('Объект, предмет исследования', 'Object and subject of research'))
    for x, head, defin, body in [(0.3, L('ОБЪЕКТ', 'OBJECT'), L('Область или явление в целом, которое изучается.', 'The field or phenomenon studied as a whole.'),
                                  L('Процесс обмена информацией о безопасности и координации туристических групп в горном туризме.', 'The process of exchanging safety information and coordinating tourist groups in mountain hiking.')),
                                 (5.24, L('ПРЕДМЕТ', 'SUBJECT'), L('Конкретный аспект объекта, на который направлено исследование.', 'The specific aspect of the object addressed by the research.'),
                                  L('Программные методы краудсорсинга опасностей, координации группы в реальном времени и доставки событий без сети в мобильной платформе.', 'Software methods of crowdsourced hazard reporting, real-time group coordination and offline delivery in a mobile platform.'))]:
        shape(s, x, 0.95, 4.46, 3.25, WHITE, LINE); shape(s, x, 0.95, 4.46, 0.6, RED)
        text(s, x, 0.95, 4.46, 0.6, head, 15, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
        text(s, x + 0.15, 1.65, 4.1, 0.5, defin, 10.5, MUTED, italic=True)
        text(s, x + 0.15, 2.25, 4.1, 1.9, body, 13, INK)
    shape(s, 0.3, 4.32, 9.4, 0.95, PALE, BLUE)
    text(s, 0.45, 4.32, 9.1, 0.95, [[(L('Гипотеза: ', 'Hypothesis: '), {'bold': True, 'color': BLUE}),
                                     (L('Realtime + локальная очередь доводят отметку, позицию и SOS до группы за ≤ 5 с в 95 % случаев — минимум в 5 раз быстрее опроса раз в 30 с — и доставляют ≥ 95 % отметок, созданных без сети.',
                                        'Realtime + a local outbox deliver a report, a position and an SOS to the group in ≤ 5 s for 95 % of events — at least 5× faster than 30-s polling — and deliver ≥ 95 % of offline reports.'), {})]], 12, INK, anchor=MSO_ANCHOR.MIDDLE)

    # 6–9 theory base and architecture (template slide 6, 3–4 slides allowed)
    base = L('Теоретическая база и общая архитектура', 'Theoretical basis and architecture')
    s = slide(base + L(': аналоги и новизна', ': analogues and novelty'))
    Y, N = L('да', 'yes'), L('нет', 'no')
    table(s, 0.3, 0.95, 9.4, [[L('Возможность', 'Capability'), 'FriendHike', 'AllTrails Live Share', 'Varsom RegObs', 'AlaTau'],
                              [L('Отметки об опасностях', 'Crowdsourced hazards'), L('не описано', 'not described'), L('не описано', 'not described'), Y, L('да: срок жизни + голоса', 'yes: TTL + votes')],
                              [L('Живая карта группы', 'Live group map'), L('групповые походы', 'group hikes'), L('ссылка одному', 'one-to-many link'), N, L('да + отставание', 'yes + separation')],
                              [L('Контроль возвращения', 'Return control'), L('не описано', 'not described'), L('время окончания', 'end time shared'), N, L('2 этапа эскалации', '2-stage escalation')],
                              [L('SOS без интернета', 'SOS without data'), L('не описано', 'not described'), L('не описано', 'not described'), N, L('звонок 112 + SMS', 'call 112 + SMS')],
                              [L('Маршруты Иле-Алатау', 'Ile-Alatau coverage'), Y, L('глобально', 'global'), L('Норвегия', 'Norway'), Y]],
          [2.4, 1.6, 1.9, 1.5, 2.0], 11.5, 0.42)
    keybar(s, L('Новизна:', 'Novelty:'), L('сочетание для одной группы на одном маршруте — отметки со сроком жизни и взвешенными голосами, живая карта с предупреждениями, эскалация и SOS без интернета.',
                                          'the combination for one group on one route — time-limited weighted reports, live map with warnings, escalation and SOS without data.'), 4.0, 0.75)
    text(s, 0.3, 4.85, 9.4, 0.4, L('eQonaq и Almaty Hike — сервисы регистрации, они дополняют AlaTau.', 'eQonaq and Almaty Hike are registration services; they complement AlaTau.'), 11, MUTED, italic=True)

    s = slide(base + L(': роли и функции', ': roles and functions'))
    pic(s, TH / 'build' / 'diagrams' / 'usecase.png', 0.3, 0.92, w=6.2)
    text(s, 6.7, 1.0, 3.0, 4.2, [[(L('Основные функции', 'Main functions'), {'bold': True, 'color': BLUE, 'size': 13})],
                                 L('• отметка об опасности за несколько шагов', '• hazard report in a few steps'), L('• подтверждение голосами с весом репутации', '• reputation-weighted votes'),
                                 L('• поход с контрольным временем', '• hike with control time'), L('• живая карта и предупреждение об отставании', '• live map and separation warning'),
                                 L('• SOS: удержание 3 с, звонок 112, SMS', '• SOS: 3-s hold, call 112, SMS'), L('• офлайн-очередь и офлайн-демо', '• offline queue and offline demo'),
                                 L('• модерация и статистика', '• moderation and statistics')], 12, INK, space=4)

    s = slide(base + L(': архитектура системы', ': system architecture'))
    pic(s, TH / 'output' / 'architecture.png', 0.3, 0.88, h=4.2)
    text(s, 7.35, 0.95, 2.45, 4.2, [[(L('Телефон', 'Phone'), {'bold': True, 'color': GREEN})], L('React PWA / APK, индекс риска, детектор отставания, очередь IndexedDB', 'React PWA / APK, risk index, separation detector, IndexedDB outbox'),
                                    [('Supabase', {'bold': True, 'color': BLUE})], L('PostgreSQL + PostGIS + RLS, Realtime (WSS), pg_cron, Edge Functions', 'PostgreSQL + PostGIS + RLS, Realtime (WSS), pg_cron, Edge Functions'),
                                    [(L('Отказы', 'Failures'), {'bold': True, 'color': DRED})], L('нет сети → очередь; звонок и SMS всегда доступны', 'no network → outbox; call and SMS always available')], 11, INK, space=4)

    s = slide(base + L(': ключевые алгоритмы', ': key algorithms'))
    algs = [(L('Жизненный цикл отметки', 'Report lifecycle'), 'S = Σ v·(0,5 + τ/100)' if lang == 'ru' else 'S = Σ v·(0.5 + τ/100)', L('подтверждение при S ≥ 1, закрытие при S ≤ −2; срок жизни 3–720 ч', 'confirmed at S ≥ 1, closed at S ≤ −2; TTL 3–720 h')),
            (L('Детектор отставания', 'Separation detector'), L('d(лидер, участник) > порог', 'd(leader, member) > threshold'), L('или > 150 м от трека → предупреждение лидеру и участнику', 'or > 150 m off track → warning to leader and member')),
            (L('Индекс риска', 'Risk index'), 'R = 0,32W + 0,28H + 0,16D + 0,14G + 0,10L' if lang == 'ru' else 'R = 0.32W + 0.28H + 0.16D + 0.14G + 0.10L', L('детерминирован; это не вероятность', 'deterministic; not a probability')),
            (L('Эскалация (R-16)', 'Escalation (R-16)'), L('контрольное время + резерв', 'control time + reserve'), L('→ участникам; через 15 мин → экстренным контактам', '→ members; +15 min → emergency contacts'))]
    for i, (h, fml, t_) in enumerate(algs):
        x = 0.3 + (i % 2) * 4.75; y = 0.98 + (i // 2) * 1.75
        card(s, x, y, 4.6, 1.6)
        shape(s, x, y, 0.06, 1.6, BLUE)
        circle(s, x + 0.14, y + 0.12, i + 1, DRED, 0.38, 12)
        text(s, x + 0.62, y + 0.1, 3.9, 0.3, h, 13, INK, True)
        text(s, x + 0.62, y + 0.45, 3.9, 0.45, fml, 13, BLUE, True)
        text(s, x + 0.62, y + 0.9, 3.9, 0.65, t_, 11.5, MUTED)
    keybar(s, L('Почему так:', 'Why:'), L('нет размеченных данных о происшествиях для обучения модели — прозрачные правила объяснимы, тестируемы и работают офлайн на телефоне.',
                                           'no labelled incident data to train a model — transparent rules are explainable, testable and run offline on the phone.'), 4.55, 0.72)

    # 10–12 main results (template slide 8)
    res = L('Основные результаты исследования', 'Main results')
    s = slide(res + L(': доставка событий', ': delivery of events'))
    text(s, 0.3, 0.82, 9.4, 0.28, L('30 повторов на рабочем сервере, два аккаунта; baseline — опрос раз в 30 с', '30 repetitions on the hosted backend, two accounts; baseline — polling every 30 s'), 10, MUTED, italic=True)
    shape(s, 0.3, 1.15, 4.6, 3.15, PALE, LINE); pic(s, TH / 'build' / 'charts' / 'm1_report_vs_polling.png', 0.35, 1.2, w=4.5)
    table(s, 5.15, 1.15, 4.6, [[L('Измерение (n = 30)', 'Measurement (n = 30)'), L('медиана', 'median'), 'p95'],
                               [L('Отметка, Realtime', 'Report, Realtime'), num_(M1['median']) + L(' с', ' s'), num_(M1['p95']) + L(' с', ' s')],
                               [L('Отметка, опрос 30 с', 'Report, 30-s polling'), num_(M1['base_median']) + L(' с', ' s'), num_(M1['base_p95']) + L(' с', ' s')],
                               [L('Позиция участника', 'Member position'), num_(M2['median']) + L(' с', ' s'), num_(M2['p95']) + L(' с', ' s')],
                               [L('SOS / отмена', 'SOS / cancel'), num_(M3['median']) + ' / ' + num_(M3['c_median']), num_(M3['p95']) + ' / ' + num_(M3['c_p95'])],
                               [L('Без сети → доставлено', 'Offline → delivered'), num_(M4['median']) + L(' с', ' s'), M4['delivered']],
                               [L('Отставание, ложных', 'Separation, false'), num_(M5['median']) + L(' с', ' s'), str(M5['false'])]], [2.3, 1.15, 1.15], 11, 0.44)
    keybar(s, L('Ключевой вывод:', 'Key result:'), L(f"Realtime доставляет отметку за {num_(M1['median'])} с — в {num_(M1['ratio'])} раза быстрее опроса; все {M4['delivered'].split('/')[0]} отметок без сети доставлены. За 5 с турист проходит ≈ 5,6 м.",
                                                    f"Realtime delivers a report in {M1['median']} s — {M1['ratio']}× faster than polling; all {M4['delivered'].split('/')[0]} offline reports delivered. In 5 s a hiker walks ≈ 5.6 m."))

    s = slide(res + L(': приложение', ': the application'))
    for i, (key, cap) in enumerate([('map', L('Карта и отметки', 'Map and hazards')), ('report_form', L('Отметка за шаги', 'Report form')), ('group', L('Группа и отставание', 'Group and separation')), ('sos', L('SOS и координаты', 'SOS and coordinates'))]):
        pic(s, f['shots'][key], 0.55 + i * 2.35, 0.92, h=3.55)
        text(s, 0.35 + i * 2.35, 4.5, 2.05, 0.3, cap, 11, INK, True, PP_ALIGN.CENTER)
    text(s, 0.3, 4.9, 9.4, 0.4, L(f"Сайт {meta['site'].replace('https://', '')} · PWA и APK {meta['version']} · офлайн-демо группы из 4 человек", f"Site {meta['site'].replace('https://', '')} · PWA and APK {meta['version']} · offline demo of a group of four"), 11, MUTED, italic=True, align=PP_ALIGN.CENTER)

    s = slide(res + L(': тестирование', ': testing'))
    colour = {L('выполнено', 'met'): GREEN, L('частично', 'partially met'): AMBER, L('не проверено', 'not verified'): DRED}
    q = [[L('Критерий', 'Criterion'), L('Метод', 'Method'), L('Результат', 'Result')],
         [L('Функциональность', 'Functionality'), L('приёмочные сценарии', 'acceptance tests'), f"{f['tests']['passed']} / {f['tests']['total']}"],
         [L('Эскалация (R-16)', 'Escalation (R-16)'), L('SQL-тест T-31', 'SQL test T-31'), L('очередь: оба этапа по 1 разу', 'queue: both stages once')],
         [L('Индекс риска', 'Risk index'), L('30 запусков, ±10', '30 runs, ±10'), f"{M6['identical']}/{M6['n']} " + L('одинаковы', 'identical')],
         [L('Производительность', 'Performance'), 'Lighthouse, 5', f"{M7['performance']['mean']} / {M7['accessibility']['mean']}"],
         [L('Удобство с туристами', 'Usability with hikers'), L('не проводилось', 'not performed'), L('план до защиты', 'planned')]]
    table(s, 0.3, 0.95, 5.6, q, [2.0, 1.9, 1.7], 11, 0.5)
    st = [[L('Требования', 'Requirements'), L('Статус', 'Status')],
          [f"{cnt.get('met', 0)} / {f['req']['total']}", L('выполнено', 'met')], ['R-01, R-12', L('частично', 'partially met')], ['R-15', L('не проверено', 'not verified')]]
    table(s, 6.15, 0.95, 3.55, st, [1.6, 1.95], 12, 0.5, colour)
    text(s, 6.15, 3.1, 3.55, 1.3, L('R-01 — письмо на внешний ящик; R-12 — вычитка казахского носителем; R-15 — push на реальные телефоны.', 'R-01 — external e-mail; R-12 — native Kazakh review; R-15 — push on physical phones.'), 11, MUTED)
    keybar(s, L('Ключевой вывод:', 'Key result:'), L('лабораторная проверка пройдена; непроверенные пункты требуют реальных устройств и людей — они в плане до итоговой защиты.',
                                                    'laboratory verification passed; open items need physical devices and people — they are planned before the final defence.'))

    # 13 proposals (template slide 9)
    s = slide(L('Разработанные предложения и рекомендации', 'Developed solution'))
    blocks = [(L('Краудсорсинг', 'Crowdsourcing'), L('Отметка за шаги, срок жизни по типу, голоса с весом репутации, удалённые отметки с весом 35 %, модерация.', 'Report in a few steps, TTL by type, reputation-weighted votes, remote reports at 35 %, moderation.')),
              (L('Координация группы', 'Group coordination'), L('Поход с контрольным временем, приглашения, живая карта, отставание и сход с трека, чат и «Сбор!».', 'Hike with control time, invitations, live map, separation and off-track warnings, chat and "Regroup!".')),
              (L('SOS и эскалация', 'SOS and escalation'), L('Удержание 3 с, координаты DD/DMS, звонок 112 и SMS; эскалация пропуска возвращения в 2 этапа.', '3-s hold, DD/DMS coordinates, call 112 and SMS; two-stage escalation of a missed return.')),
              (L('Офлайн и риск', 'Offline and risk'), L('Очередь IndexedDB, офлайн-маршруты, офлайн-демо; индекс риска и сравнение 7 дней.', 'IndexedDB outbox, offline routes and demo; risk index and seven-day comparison.'))]
    for i, (h, t_) in enumerate(blocks):
        x = 0.28 + i * 2.38
        card(s, x, 1.0, 2.2, 3.8)
        shape(s, x, 1.0, 2.2, 0.6, cols[i]); text(s, x, 1.0, 2.2, 0.6, f'0{i + 1}', 20, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
        text(s, x + 0.1, 1.68, 2.0, 0.45, h, 12.5, INK, True, PP_ALIGN.CENTER)
        text(s, x + 0.1, 2.2, 2.0, 2.5, t_, 11.5, MUTED, align=PP_ALIGN.CENTER)
    text(s, 0.3, 5.0, 9.4, 0.4, L('Основа: ISO/IEC/IEEE 29148 (требования), закон РК о персональных данных, рекомендации МЧС о походах в горы.', 'Basis: ISO/IEC/IEEE 29148 (requirements), Law of Kazakhstan on personal data, MES recommendations for mountain hikes.'), 11, MUTED, italic=True)

    # 14 effect (template slide 10)
    s = slide(L('Ожидаемый эффект и практическая значимость', 'Expected effect and practical significance'))
    mets = [('⚡', num_(M1['ratio']) + '×', L('быстрее опроса', 'faster than polling'), L('доставка отметки группе', 'report delivery to the group')),
            ('⏱', num_(M1['median']) + L(' с', ' s'), L('медиана доставки', 'median delivery'), L(f"p95 {num_(M1['p95'])} с", f"p95 {M1['p95']} s")),
            ('📶', M4['delivered'], L('без сети доставлено', 'offline delivered'), L('ни одной потери', 'no report lost'))]
    for i, (ic, big, lab, sub) in enumerate(mets):
        x = 0.35 + i * 3.17
        shape(s, x, 1.0, 2.95, 2.4, WHITE, LINE)
        text(s, x, 1.05, 2.95, 0.5, ic, 22, INK, align=PP_ALIGN.CENTER)
        text(s, x, 1.55, 2.95, 0.65, big, 28, BLUE, True, PP_ALIGN.CENTER)
        text(s, x, 2.25, 2.95, 0.3, lab, 12, INK, True, PP_ALIGN.CENTER)
        text(s, x + 0.1, 2.6, 2.75, 0.6, sub, 11, MUTED, align=PP_ALIGN.CENTER)
    for i, (h, t_) in enumerate([(L('Теоретическая значимость', 'Theoretical significance'), L('Модель связи возраста, статуса и репутации отметки с решением о походе; прозрачный индекс риска.', 'A model linking age, status and reputation of reports to hike decisions; a transparent risk index.')),
                                  (L('Практическая значимость', 'Practical significance'), L('Сайт, PWA и APK для туристов, гидов и спасателей Алматы; офлайн-демо для обучения.', 'Site, PWA and APK for hikers, guides and rescuers of Almaty; offline demo for training.')),
                                  (L('Апробация результатов', 'Approbation'), L('Запланирована: полевой тест на двух телефонах и пилот с участниками до итоговой защиты.', 'Planned: field test on two phones and a pilot with participants before the final defence.'))]):
        x = 0.35 + i * 3.17
        shape(s, x, 3.55, 2.95, 1.6, WHITE, LINE)
        text(s, x + 0.1, 3.62, 2.75, 0.35, h, 12, INK, True)
        text(s, x + 0.1, 3.98, 2.75, 1.1, t_, 11, MUTED)

    # 15 conclusions (template slide 11)
    s = slide(L('Выводы по дипломной работе', 'Conclusions'))
    concl = [L('Анализ источников и аналогов показал: ни одно решение не сочетает краудсорсинг опасностей с контролем одной группы.', 'Analysis showed that no solution combines crowdsourced hazards with control of one group.'),
             L(f"Составлена SRS из {f['req']['total']} требований с порогами и спроектирована трёхуровневая архитектура с привязкой требований к компонентам.", f"An SRS of {f['req']['total']} requirements and a three-tier architecture with requirement mapping were produced."),
             L(f"Реализована платформа {meta['version']}: отметки, группа, отставание, эскалация, SOS, офлайн-очередь, индекс риска.", f"Platform {meta['version']} implemented: reports, group, separation, escalation, SOS, offline queue, risk index."),
             L(f"Гипотеза подтверждена в лаборатории: p95 {num_(M1['p95'])} / {num_(M2['p95'])} / {num_(M3['p95'])} с, в {num_(M1['ratio'])} раза быстрее опроса; требований выполнено {cnt.get('met', 0)} из {f['req']['total']}; готовность {rd['total']} %.",
               f"Hypothesis confirmed in the lab: p95 {M1['p95']} / {M2['p95']} / {M3['p95']} s, {M1['ratio']}× faster than polling; {cnt.get('met', 0)} of {f['req']['total']} requirements met; readiness {rd['total']} %."),
             L('Дальше: полевой тест на iPhone и Android, свой SMTP, push на телефонах, вычитка казахского, пилот с участниками.', 'Next: field test on iPhone and Android, own SMTP, push on phones, Kazakh review, pilot with participants.')]
    for i, t_ in enumerate(concl):
        y = 1.0 + i * 0.88
        circle(s, 0.3, y + 0.08, i + 1, DRED, 0.5, 13)
        shape(s, 0.95, y, 8.75, 0.72, WHITE if i % 2 == 0 else PALE, LINE)
        text(s, 1.1, y, 8.45, 0.72, t_, 12, INK, anchor=MSO_ANCHOR.MIDDLE)

    # 16 thanks (template slide 12)
    s = prs.slides.add_slide(LAY)
    shape(s, 0, 4.88, 10, 0.75, RED)
    pic(s, LOGO, 0.25, 0.12, h=0.85)
    ln = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(1.5), Inches(1.0), Inches(8.5), Inches(1.0)); ln.line.color.rgb = INK; ln.line.width = Pt(0.75)
    text(s, 1.81, 1.76, 6.58, 0.71, L('Благодарим за внимание!', 'Thank you for your attention!'), 30, INK, True, PP_ALIGN.CENTER)
    ln = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(2.05), Inches(2.47), Inches(8.05), Inches(2.47)); ln.line.color.rgb = INK; ln.line.width = Pt(0.75)
    text(s, 2.5, 2.61, 5.0, 0.4, L('Готовы ответить на вопросы комиссии', "Ready to answer the committee's questions"), 15, INK, italic=True, align=PP_ALIGN.CENTER)
    text(s, 2.0, 3.3, 6.0, 0.4, meta['site'].replace('https://', '') + '  ·  ' + meta['repo'].replace('https://', ''), 12, MUTED, align=PP_ALIGN.CENTER)
    s.notes_slide.notes_text_frame.text = notes[-1][1]

    # backup
    s = slide(L('Запасной слайд: все требования и статусы', 'Backup: all requirements and statuses'))
    stat = {'met': L('выполнено', 'met'), 'partially met': L('частично', 'partially met'), 'not verified': L('не проверено', 'not verified')}
    for half, reqs in enumerate([f['requirements'][:8], f['requirements'][8:]]):
        table(s, 0.3 + half * 4.75, 0.95, 4.6, [('ID', L('Требование', 'Capability'), L('Статус', 'Status'))] + [(r['id'], r['name'], stat[r['status']]) for r in reqs], [0.65, 2.55, 1.4], 10.5, 0.42, colour)
    s.notes_slide.notes_text_frame.text = ''
    s = slide(L('Запасной слайд: модель данных и развёртывание', 'Backup: data model and deployment'))
    pic(s, TH.parent / 'architecture' / 'er.png', 0.3, 0.95, w=4.6); pic(s, TH.parent / 'architecture' / 'deployment.png', 5.1, 0.95, w=4.6)
    s.notes_slide.notes_text_frame.text = ''
    s = slide(L('Запасной слайд: последовательность «отметка → группа»', 'Backup: sequence "report → group"'))
    pic(s, TH.parent / 'architecture' / 'report-realtime.png', 1.0, 0.9, h=4.4)
    s.notes_slide.notes_text_frame.text = ''
    s = slide(L('Запасной слайд: открытые дефекты', 'Backup: open defects'))
    table(s, 0.3, 0.95, 9.4, [('ID', L('Важность', 'Severity'), L('Описание', 'Description'), L('Статус', 'Status'))] + [(d['id'], d['severity'], d['description'], d['status']) for d in f['defects']['list'] if not d['status'].startswith('fixed')], [0.8, 1.3, 4.9, 2.4], 11, 0.5)
    text(s, 0.3, 4.4, 9.4, 0.5, L(f"Всего дефектов {f['defects']['total']}, исправлено {f['defects']['total'] - f['defects']['open']} (журнал — приложение C).", f"{f['defects']['total']} defects logged, {f['defects']['total'] - f['defects']['open']} fixed (Appendix C)."), 12, MUTED)
    s.notes_slide.notes_text_frame.text = ''
    name = 'AlaTau_presentation_predefence' + ('' if lang == 'ru' else '_EN') + '.pptx'
    prs.save(TH / 'output' / name)
    return name, len(prs.slides)


for lang in ('ru', 'en'):
    n, c_ = build(lang)
    print('saved', n, c_, 'slides')
