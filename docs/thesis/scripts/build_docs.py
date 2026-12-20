"""Passport, worksheet, AI declaration, consent form and evidence files (DOCX/XLSX)."""
import json, pathlib, csv
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Cm, Pt, RGBColor
from docxgen import table_borders, set_cell_shading, fix_table_width, keep_row_together, set_repeat_header
from acceptance import reconcile
import sys
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.drawing.image import Image as XLImage

TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
EVO = OUT / 'evidence'
EVO.mkdir(parents=True, exist_ok=True)
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
reconcile(f)
m, meta = f['m'], f['meta']
M1, M2, M3, M4, M5, M6, M7 = (m[k] for k in ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'])
TBF = '[TO BE FILLED BY THE TEAM]'


def new_doc(margins=(2, 1.5, 2, 2), font='Times New Roman', size=12):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin, s.right_margin, s.top_margin, s.bottom_margin = (Cm(x) for x in margins)
    st = d.styles['Normal']; st.font.name = font; st.font.size = Pt(size)
    st.paragraph_format.space_after = Pt(0); st.paragraph_format.space_before = Pt(0); st.paragraph_format.line_spacing = 1.0
    return d


def para(d, txt, size=None, bold=False, align=None, after=4, color=None):
    p = d.add_paragraph()
    if align == 'c':
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(after)
    if bold:
        p.paragraph_format.keep_with_next = True
    r = p.add_run(txt); r.bold = bold
    if size:
        r.font.size = Pt(size)
    if color:
        r.font.color.rgb = color
    return p


def grid(d, rows, widths, size=10, header=True, shade='E8F5EC', bold_first=False):
    t = d.add_table(rows=len(rows), cols=len(rows[0]))
    table_borders(t); t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            c = t.cell(i, j); c.width = Cm(widths[j])
            p = c.paragraphs[0]
            r = p.add_run(str(val)); r.font.size = Pt(size)
            r.bold = (header and i == 0) or (bold_first and j == 0)
            if header and i == 0:
                set_cell_shading(c, shade)
    if header:
        set_repeat_header(t.rows[0])
    for row in t.rows:
        keep_row_together(row)
    fix_table_width(t, widths)
    return t


# ---------------- Passport (one page) ----------------
d = new_doc(margins=(1.4, 1.3, 1.3, 1.3), font="Arial", size=10)
para(d, 'PROJECT PASSPORT · AlaTau', 13, True, 'c', 1, RGBColor(0x1E, 0x7F, 0x3B))
para(d, f"{meta['university']} · {meta['department']} · group {meta['group']} · {meta['city_year']}", 8.5, False, 'c', 1)
para(d, 'Kanatbek N., Yeldossuly S., Tajibayev A., Tazhgaliyev T. · Advisor: ' + meta['advisor'] + ' ' + meta['advisor_position'], 8.5, False, 'c', 4)
c = f['req']['counts']
rows = [
    ['Element', 'Content'],
    ['Topic and type of system', f"{meta['title_en']}. Mobile application (PWA for iOS/Android + Android APK) with a cloud backend (Supabase)."],
    ['Problem and aim', f"In 2025 rescuers carried out {f['context']['rescue_ops']} operations and rescued {f['context']['rescued']} people in the mountains of Almaty (Kazinform, 23.12.2025); hazard information and group arrangements are scattered across chats. Aim: one platform for crowdsourced hazards, live group coordination and SOS that works with poor connectivity."],
    ['Hypothesis', 'Realtime delivery with a local outbox brings a hazard report, a member position and an SOS to the group in ≤ 5 s for 95 % of events (p95 ≤ 5 s), at least 5 times faster than polling every 30 s, and delivers ≥ 95 % of offline reports after reconnection.'],
    ['Main requirements with thresholds', 'R-05, R-06 and R-08 require at least 95 % of reports, positions and SOS events within 5 s. R-07 and R-09 require at least 29/30 detections and offline deliveries. R-16 queues alerts for members after the deadline plus reserve and for linked contacts 15 min later. A return cancels pending alerts.'],
    ['Architecture', 'Phone (React PWA/APK: UI, on-device risk index and separation detector, IndexedDB outbox, service worker, GPS) → HTTPS / WSS → Supabase (Auth, Data API + RPC, PostgreSQL + PostGIS + RLS, Realtime, pg_cron, Edge Functions, Storage) → Web Push; Vercel hosts the static app; external: map tiles, Open-Meteo, GSM 112/SMS. R-05/06/08 → Realtime; R-07/R-10 → phone; R-09 → outbox; R-02 → RLS.'],
    ['Solution', 'Report lifecycle with type-specific TTL and reputation-weighted votes (confirmed at S ≥ 1, closed at S ≤ −2); separation rule (distance to leader > threshold or > 150 m off track); deterministic risk index R = 0.32W + 0.28H + 0.16D + 0.14G + 0.10L; two-stage escalation of a missed return time; SOS with 3-s hold, call 112 and SMS draft.'],
    ['Main result with a number', f"Median report delivery was {M1['median']} s with Realtime and {M1['base_median']} s with polling. The ratio was {M1['ratio']}×. The p95 was {M1['p95']} s for reports, {M2['p95']} s for positions and {M3['p95']} s for SOS. Offline delivery reached {M4['delivered']}. " + f['tests']['brief']],
    ['Readiness of the work', f"{f['readiness']['total_exact']} % by section 6 Г ({f['readiness']['total']} % rounded)."],
    ['Status of requirements', f['req']['brief'] + ' R-01 needs external email and iOS sign-in. R-12 needs native Kazakh review. R-15 needs physical push receipts.'],
    ['Limitations', f"Two clients shared one computer. The Supabase server ran in ap-south-1. Positions and network loss were simulated. A temporary RLS policy isolated test reports. T-31 verified the R-16 queue without sending real messages. The lower 95 % bound for offline delivery was {M4['share_ci_low']} %."],
    ['Safety and ethics', 'GPS shared only with consent and only during a hike; medical card only during own SOS; call and SMS always started by the user; only synthetic data (database outside Kazakhstan); field test only with written consent and anonymised data.'],
    ['What next', 'Field test on iPhone + Android; own SMTP and e-mail sign-in in the installed PWA; push on locked phones; end-to-end escalation measurement; pilot with participants; expert review of first-aid and Kazakh texts.'],
]
grid(d, rows, [3.6, 14.7], size=10.5, bold_first=True)
para(d, f"Site: {meta['site']} · Release: {meta['release']} · Repository: {meta['repo']}", 8, False, 'c', 0)
d.save(OUT / 'Kanatbek_Nurdos_Pasport.docx')

# ---------------- Worksheet A–G ----------------
d = new_doc(size=11)
para(d, 'WORKSHEET FOR THE PRE-DEFENCE (section 6, items А–Ж of the guidelines)', 13, True, 'c', 2)
para(d, f"Project: AlaTau · group {meta['group']} · prepared {meta['built']}. Items that only the team can confirm are left empty or marked {TBF}.", 10, False, 'c', 8)
para(d, 'А. Inventory of the package', 12, True)
grid(d, [['Material', 'Format / location', 'Ready (yes / no)', 'Comment']] + [
    ['Diploma draft (≥ 70 %)', 'Kanatbek_Nurdos_Chernovik.docx / .pdf', 'yes', f"readiness {f['readiness']['total']} %"],
    ['Architecture diagram (text, slide, file)', 'architecture.png / .pdf; Figure 2.1; slide 5', 'yes', ''],
    ['Presentation (10 slides + backup)', 'Kanatbek_Nurdos_Prezentatsiya.pptx / .pdf', 'yes', '10 + 6 backup slides'],
    ['Project passport (1 page A4)', 'Kanatbek_Nurdos_Pasport.docx / .pdf', 'yes', 'print one copy'],
    ['Demonstration and backup video', 'Demo_script.md and demo/ with two videos and AlaTau.apk', 'yes', 'live site + offline demo mode'],
    ['Requirements matrix, tests, defect log', 'evidence/Requirements_matrix.xlsx, Test_cases.xlsx, Defect_log.xlsx and sql/', 'yes', f"{f['req']['total']} requirements. {f['tests']['passed']}/{f['tests']['total']} cases passed."],
    ['Plagiarism report, AI declaration', 'Plagiarism_check.md, AI_Declaration.docx', 'partly', 'plagiarism check to be run by the team'],
    ['Participant consent (if people)', 'Consent_Form.docx (template)', 'template', 'no participants yet'],
    ['Copy on a second medium', '', '', TBF],
], [4.3, 6.2, 2.2, 4.3], size=9)
para(d, '', after=6)
para(d, 'Б. Structure of the presentation', 12, True)
grid(d, [['No.', 'Slide', 'Headline (conclusion)', 'Time', 'Ready']] + [
    ['1', 'Title', 'AlaTau: a mobile platform for mountain tourism safety…', '0.5 min', 'yes'],
    ['2', 'Problem and aim', f"Rescuers helped {f['context']['rescued']} people in 2025 – hazard information still travels by chat", '1 min', 'yes'],
    ['3', 'Analogues and novelty', 'No analysed application joins crowdsourced hazards with control of one group', '1 min', 'yes'],
    ['4', 'Requirements', f"Five of {f['req']['total']} requirements use a five-second target", '1 min', 'yes'],
    ['5', 'Architecture', 'Three tiers – every requirement is anchored to a component', '1.5 min', 'yes'],
    ['6', 'Key decision', 'Three transparent rules decide what the group sees', '1.5 min', 'yes'],
    ['7', 'Readiness', f"The work is {f['readiness']['total']} % ready", '1 min', 'yes'],
    ['8', 'Verification and results', f"Median report delivery took {M1['median']} s with Realtime", '1.5 min', 'yes'],
    ['9', 'Limitations', 'Field tests on phones are still needed', '0.5 min', 'yes'],
    ['10', 'Conclusion and plan', f"The prototype met {f['req']['met']} of {f['req']['total']} requirements in the lab", '0.5 min', 'yes'],
], [1.0, 3.2, 8.6, 1.6, 1.6], size=9)
para(d, '', after=6)
para(d, 'В. System architecture', 12, True)
grid(d, [
    ['Diagram attached (file, figure number)', 'architecture.png / architecture.pdf; Figure 2.1 of the draft; slide 5'],
    ['Components and purpose', 'Phone: UI, safety logic (risk.js, separation.js, hazards.js), offline layer (service worker, IndexedDB outbox), SOS and sensors. Vercel: static hosting. Supabase: Auth, Data API + RPC, PostgreSQL + PostGIS + RLS, Realtime, pg_cron, Edge Functions (notify, weather, guide), Storage.'],
    ['Connections and data flows', 'HTTPS: app shell, REST/RPC with JWT (reports, votes, groups, positions, SOS), photos, weather; WSS: Realtime change events to group members; Web Push (VAPID) via push services; HTTPS: map tiles, Open-Meteo; GSM: call 112 and SMS started by the user.'],
    ['Technologies and versions', f"React {f['versions']['react']}, Vite {f['versions']['vite']}, MapLibre GL {f['versions']['maplibre-gl']}, supabase-js {f['versions']['@supabase/supabase-js']}, Capacitor {f['versions']['@capacitor/core']}, vite-plugin-pwa {f['versions']['vite-plugin-pwa']}, Node.js {f['versions']['node']}; Supabase Free (PostgreSQL + PostGIS), Vercel Hobby."],
    ['Where each component runs', 'Phone (browser PWA or Android APK); Vercel CDN; Supabase cloud (region ap-south-1); external services in their own clouds; mobile network.'],
    ['System boundary', 'Inside: client, hosting, Supabase project. Outside: map tiles, Open-Meteo, push services, mobile network, rescue service 112, official registration (Almaty Hike), users.'],
    ['Security, privacy, failures', 'RLS on every table; GPS only during an active hike, hidden after 15 min; medical card only during own SOS; secrets only on the server. No network → outbox with visible state; server down → back-off; no forecast → dated cache, no green verdict; app closed → server escalation.'],
], [4.3, 12.7], size=9, header=False, bold_first=True)
para(d, '', after=4)
grid(d, [['Requirement', 'Component', 'Verification (test T-…, measurement M-…)']] + [
    [f"{r['id']} {r['name']}", r['component'], r['tests'] + (f"; {k.replace('M', 'M-')}" if (k := next((a for a, b in f['m_map'].items() if b == r['id']), None)) else '')] for r in f['requirements']],
    [5.0, 6.5, 5.5], size=9)
para(d, '', after=6)
para(d, 'Г. Weighted readiness assessment (section 6 Г)', 12, True)
grid(d, [['Section', 'Weight, %', 'Readiness, %', 'Contribution, %']] + [[s['name'], s['weight'], s['ready'], s['contrib']] for s in f['readiness']['sections']]
     + [['Total', 100, '', f['readiness']['total_exact']]], [9.5, 2.4, 2.6, 2.5], size=9)
para(d, '', after=2)
grid(d, [['Total readiness (sum of contributions), %', f"{f['readiness']['total_exact']} % ({f['readiness']['total']} % rounded)"],
         ['If below 70 %: what and by when', 'Not applicable (≥ 70 %). Remaining work and dates: see the plan in the Conclusion of the draft; dates ' + TBF]], [8.5, 8.5], size=9, header=False, bold_first=True)
para(d, '', after=6)
para(d, 'Д. Project passport', 12, True)
para(d, 'See Kanatbek_Nurdos_Pasport (one page); the same twelve elements as in section 5 of the guidelines.', 10)
para(d, '', after=6)
para(d, 'Е. Preparation for questions', 12, True)
grid(d, [['Question of the committee', 'Short answer (conclusion, then argument with a number)']] + [
    ['Why this topic, what is the relevance?', f"Mountain accidents near Almaty are frequent: {f['context']['rescue_ops']} rescue operations and {f['context']['rescued']} people rescued in 2025 (Kazinform); hazard information is scattered in chats."],
    ['What is new (according to the search)?', 'The combination for one group on one route: crowdsourced hazards with TTL and weighted votes + live group map with separation warnings + escalation of a missed return + SOS without mobile data; none of the four analogues documents all of them.'],
    ['Why this architecture; what if a component fails?', 'Push (Realtime) instead of polling and an offline outbox: report median ' + M1['median'] + ' s vs ' + M1['base_median'] + ' s with polling; if the network fails, actions wait in the outbox (' + M4['delivered'] + ' delivered after reconnect), and call/SMS remain available.'],
    ['Why this algorithm, platform, device?', 'Transparent formulas, because there are no incident data to train a model; PWA + Capacitor to install without stores on iOS and Android from one code base; Supabase for PostGIS, RLS and Realtime on a free tier.'],
    ['How did you check that it works?', f['tests']['brief'] + ' T-31 checked the notification queue and cancellation for R-16 without sending messages.'],
    ['Which checks remain open?', f['req']['brief'] + ' We still need to test external email on iOS, obtain a native review of the Kazakh text and verify push on both phones.'],
    ['What was done independently, what was reused, where was AI used?', 'Code written by the AI agent GPT-6.3 Astra (Codex) to the team\'s briefs; text drafted by Claude; open-source libraries and Supabase reused; requirements, review and verification by the team. ' + TBF],
], [5.5, 11.5], size=9)
para(d, '', after=2)
grid(d, [['My weakest point and what I will do about it', 'All latency results come from one computer with a stable network, not from phones in the mountains. Action: the field test on two phones according to FIELD_TEST.md before the final defence. ' + TBF]], [5.5, 11.5], size=9, header=False, bold_first=True)
para(d, '', after=6)
para(d, 'Ж. Checklist on the eve of the pre-defence', 12, True)
grid(d, [['Item', 'Yes', 'No']] + [[x, '', ''] for x in [
    'Readiness ≥ 70 %, readiness table filled', 'Architecture diagram in the text, on a slide and as a separate file', 'Talk rehearsed aloud with a timer: ≤ 10 minutes',
    'Slides follow structure Б; numbers match the text', 'Demonstration checked; backup video and screenshots ready', 'Devices charged, cables with us',
    'Plagiarism check passed, AI declaration filled', 'All sources exist and are formatted uniformly', 'Files copied to a second medium']],
    [13.0, 2.0, 2.0], size=9)
para(d, '', after=2)
grid(d, [['Did you use an AI assistant? For what?', 'Yes. GPT-6.3 Astra in OpenAI Codex wrote the application code, tests, measurement scripts and repository documents; Claude (Anthropic) drafted the text of the note, the slides, this worksheet and the passport and checked the references. Codex updated the acceptance evidence and rebuilt the documents. See AI_Declaration.docx.'],
         ['What did you check manually (numbers, tests, sources)?', 'Automated: every number against facts.json, every reference via Crossref/HTTP or in a browser. Manually by the team: ' + TBF]],
     [5.5, 11.5], size=9, header=False, bold_first=True)
d.save(OUT / 'Kanatbek_Nurdos_Rabochiy_list.docx')

# ---------------- AI declaration ----------------
d = new_doc(size=12)
para(d, 'DECLARATION ON THE USE OF AI TOOLS', 14, True, 'c', 4)
para(d, f"Diploma project: {meta['title_en']}", 11, False, 'c', 2)
para(d, f"Authors: Kanatbek N., Yeldossuly S., Tajibayev A., Tazhgaliyev T. · group {meta['group']} · {meta['city_year']}", 11, False, 'c', 10)
ai = json.loads(json.dumps(f))  # copy
rows = [['Item', 'Declaration']] + [
    ['AI tools used', 'GPT-6.3 Astra (code agent in OpenAI Codex): application code, database migrations, automated tests, measurement scripts, repository documentation (SRS, traceability, test cases, defect log, AI usage log). Claude (Anthropic, via Claude Code): draft text of the explanatory note, presentation, project passport, worksheet, this declaration and the consent template; search and verification of references; formatting scripts.'],
    ['Purpose by area', 'Codex also updated the R-16 evidence, checked the cross-document totals and rebuilt the package. Code: implementation according to the team\'s briefs (stages 1–4). Text: drafting and editing in English on the basis of the team\'s earlier draft and the measured data. Sources: search and automatic verification (Crossref, HTTP status, manual browser check where blocked). Review: consistency checks of numbers between documents.'],
    ['What the authors did', TBF + ' (topic and aims, requirements and acceptance briefs for each stage, manual review of the deployed site, decisions on design and scope, approval of measurements and of the text).'],
    ['What was checked manually', TBF + ' (which numbers, tests, sources and chapters each author checked personally).'],
    ['What was checked automatically', 'All numbers in the draft, slides, passport and worksheet are generated from facts.json, which is computed from CSV measurements and repository files; a script verifies that they match. All 48 references were checked (sources_check.md).'],
    ['Data', 'Only synthetic test data; no personal data of real users or participants were processed by AI tools.'],
    ['Limitations', 'AI output may contain errors; the authors bear full responsibility for the content and its correctness.'],
]
grid(d, rows, [4.5, 13.0], size=10)
para(d, '', after=10)
for t in f['team']:
    para(d, f"{t['full']}: signature ______________  date ____________", 11, after=8)
d.save(OUT / 'AI_Declaration.docx')

# ---------------- Consent form (EN + RU) ----------------
d = new_doc(size=11)
for lang in ('en', 'ru'):
    if lang == 'ru':
        d.add_page_break()
    T = {
        'en': ['INFORMED CONSENT OF A PARTICIPANT IN THE FIELD TEST OF AlaTau',
               [('Purpose', 'To check on real phones how the AlaTau application shares positions within a group, queues reports without network, shows warnings and prepares an SOS message. The test is part of a diploma project of IITU students.'),
                ('What you will do', 'Install the application (PWA or APK), walk a short safe route in sight of the testers for about 60–90 minutes, create test reports and messages, keep location sharing on. No real emergency calls or SMS are sent; 112 is never dialled for testing.'),
                ('Data collected', 'Location points during the test, timestamps, battery level, test reports and photos without people, device model and OS version. No name, phone number or contacts are stored in the results.'),
                ('Anonymisation', 'Each participant receives a code (A, B, …). Positions are deleted from the server after the test; results are published only in aggregated form without exact addresses, faces or invitation codes.'),
                ('Risks and safety', 'Walking outdoors carries ordinary risks; the route avoids roads, cliffs and difficult terrain; the test stops at any real risk. Participation is voluntary.'),
                ('Right to withdraw', 'You can stop at any moment without explanation and ask to delete your data by contacting the team: ' + TBF + '.'),
                ('Storage', 'Consent forms are stored separately from the data on a university-approved drive and are accessible only to the team and the advisor.')],
               'I have read the information above, had the opportunity to ask questions and agree to participate.', 'Participant code: ____  Name: ______________________  Signature: __________  Date: __________', 'Team member: ______________________  Signature: __________'],
        'ru': ['ИНФОРМИРОВАННОЕ СОГЛАСИЕ УЧАСТНИКА ПОЛЕВОГО ИСПЫТАНИЯ AlaTau',
               [('Цель', 'Проверить на реальных телефонах, как приложение AlaTau передаёт координаты внутри группы, сохраняет отчёты без сети, показывает предупреждения и готовит SOS-сообщение. Испытание является частью дипломного проекта студентов МУИТ.'),
                ('Что вы будете делать', 'Установить приложение (PWA или APK), пройти короткий безопасный маршрут в пределах видимости испытателей примерно 60–90 минут, создать тестовые отчёты и сообщения, держать включённой передачу координат. Реальные экстренные звонки и SMS не отправляются; номер 112 для проверки не набирается.'),
                ('Какие данные собираются', 'Точки местоположения во время испытания, время, уровень заряда, тестовые отчёты и фотографии без людей, модель устройства и версия ОС. Имя, номер телефона и контакты в результатах не хранятся.'),
                ('Обезличивание', 'Каждому участнику присваивается код (A, B, …). Координаты удаляются с сервера после испытания; результаты публикуются только в обобщённом виде без точных адресов, лиц и кодов приглашений.'),
                ('Риски и безопасность', 'Прогулка на улице несёт обычные риски; маршрут не проходит по дорогам, обрывам и сложному рельефу; испытание прекращается при любой реальной опасности. Участие добровольное.'),
                ('Право отказаться', 'Вы можете прекратить участие в любой момент без объяснения причин и попросить удалить ваши данные, связавшись с командой: ' + TBF + '.'),
                ('Хранение', 'Бланки согласия хранятся отдельно от данных на утверждённом университетом диске и доступны только команде и руководителю.')],
               'Я ознакомился(-ась) с информацией, имел(а) возможность задать вопросы и согласен(-на) участвовать.', 'Код участника: ____  ФИО: ______________________  Подпись: __________  Дата: __________', 'Член команды: ______________________  Подпись: __________'],
    }[lang]
    para(d, T[0], 13, True, 'c', 4)
    para(d, meta['title_en'] if lang == 'en' else meta['title_ru'], 10, False, 'c', 8)
    grid(d, [[a, b] for a, b in T[1]], [4.0, 13.5], size=10, header=False, bold_first=True)
    para(d, '', after=6)
    para(d, T[2], 11, after=10)
    para(d, T[3], 11, after=10)
    para(d, T[4], 11, after=4)
d.save(OUT / 'Consent_Form.docx')

# Preserve verified evidence workbooks when only the publication is rebuilt.
if '--documents-only' in sys.argv:
    sys.exit(0)

# ---------------- evidence: XLSX ----------------
HDR = PatternFill('solid', fgColor='1E7F3B'); HF = Font(bold=True, color='FFFFFF')


def sheet(wb, title, header, rows, widths):
    ws = wb.create_sheet(title)
    ws.append(header)
    for c in ws[1]:
        c.fill = HDR; c.font = HF; c.alignment = Alignment(wrap_text=True, vertical='center')
    for r in rows:
        ws.append(r)
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65 + i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'A2'
    return ws


wb = openpyxl.Workbook(); wb.remove(wb.active)
sheet(wb, 'Requirements', ['ID', 'Priority', 'Capability', 'Component', 'Acceptance criterion', 'Tests', 'Measurement', 'Observed result', 'Status'],
      [[r['id'], r['priority'], r['name'], r['component'], r['criterion'], r['tests'],
        next((a.replace('M', 'M-') for a, b in f['m_map'].items() if b == r['id']), ''), r['observed_thesis'], r['status']] for r in f['requirements']],
      [7, 9, 22, 24, 60, 16, 12, 50, 14])
wb.save(EVO / 'Requirements_matrix.xlsx')
wb = openpyxl.Workbook(); wb.remove(wb.active)
sheet(wb, 'Test cases', ['ID', 'Requirement', 'Scenario', 'Steps', 'Expected', 'Actual', 'Status'],
      [[t['id'], t['req'], t['scenario'], t['steps'], t['expected'], t['actual'], t['status']] for t in f['testcases']], [7, 11, 22, 50, 40, 45, 10])
wb.save(EVO / 'Test_cases.xlsx')
wb = openpyxl.Workbook(); wb.remove(wb.active)
sheet(wb, 'Defects', ['ID', 'Date', 'Severity', 'Description', 'Cause', 'Resolution', 'Fix commit', 'Status'],
      [[x['id'], x['date'], x['severity'], x['description'], x['cause'], x['resolution'], x['commit'], x['status']] for x in f['defects']['list']], [7, 11, 10, 36, 40, 40, 16, 22])
wb.save(EVO / 'Defect_log.xlsx')

REPO = TH.parents[1]
EV = REPO / 'docs' / 'evidence'
wb = openpyxl.Workbook(); wb.remove(wb.active)
summ = [['M-1', 'Report A → B, Realtime (R-05)', M1['n'], M1['median'], M1['median_ci'], M1['p95'], M1['min'], M1['max'], M1['share5'], M1['share5_ci']],
        ['M-1b', 'Same reports, polling 30 s (baseline)', M1['base_n'], M1['base_median'], M1['base_median_ci'], M1['base_p95'], M1['base_min'], M1['base_max'], '', ''],
        ['M-2', 'Position A → B (R-06)', M2['n'], M2['median'], M2['median_ci'], M2['p95'], M2['min'], M2['max'], M2['share5'], M2['share5_ci']],
        ['M-3', 'SOS A → B (R-08)', M3['n'], M3['median'], M3['median_ci'], M3['p95'], M3['min'], M3['max'], M3['share5'], M3['share5_ci']],
        ['M-3b', 'SOS cancellation A → B (R-08)', M3['c_n'], M3['c_median'], M3['c_median_ci'], M3['c_p95'], M3['c_min'], M3['c_max'], M3['c_share5'], M3['c_share5_ci']],
        ['M-4', 'Offline report delivered after reconnect (R-09)', M4['n'], M4['median'], M4['median_ci'], M4['p95'], M4['min'], M4['max'], M4['delivered'], M4['share_ci']],
        ['M-5', 'Separation warning (R-07)', M5['n'], M5['median'], M5['median_ci'], M5['p95'], M5['min'], M5['max'], f"{M5['detected']}/{M5['n']}; false {M5['false']}", ''],
        ['M-6', 'Risk index computation, ms (R-10)', M6['n'], M6['median_ms'], '', M6['p95_ms'], '', M6['max_ms'], f"{M6['identical']}/{M6['n']} identical", ''],
        ['M-7', 'Lighthouse mobile, 5 runs (R-14)', M7['n'], '', '', '', '', '', f"Perf {M7['performance']['mean']} / A11y {M7['accessibility']['mean']} / BP {M7['best_practices']['mean']} / SEO {M7['seo']['mean']}", '']]
ws = sheet(wb, 'Summary', ['ID', 'Measurement', 'n', 'Median, s', '95 % CI median, s', 'p95, s', 'Min, s', 'Max, s', 'Result', '95 % Wilson CI, %'], summ, [7, 42, 5, 10, 16, 9, 9, 9, 30, 16])
ws.append([]); ws.append(['Method: p95 = nearest rank; CI of median = percentile bootstrap, 10 000 resamples, seed 130, blocks of 5 for network series; proportions = Wilson. Source CSV: docs/evidence. Measured on 20 December 2026.'])
row = ws.max_row + 2
for img in ['m1_report_vs_polling.png', 'm2_m3_latency.png', 'm6_sensitivity.png', 'm7_lighthouse.png']:
    im = XLImage(str(TH / 'build' / 'charts' / img)); im.width, im.height = im.width * 0.35, im.height * 0.35
    ws.add_image(im, f'B{row}'); row += int(im.height / 20) + 2
for name in ['report', 'polling', 'location', 'sos', 'cancel', 'offline', 'separation', 'risk', 'sensitivity', 'lighthouse']:
    with open(EV / (name + '.csv'), encoding='utf-8') as fh:
        data = list(csv.reader(fh))
    s2 = sheet(wb, name, data[0], [[float(x) if x.replace('.', '', 1).replace('-', '', 1).isdigit() else x for x in r] for r in data[1:]], [14] * len(data[0]))
wb.save(EVO / 'Measurements.xlsx')
for img in ['m1_report_vs_polling.png', 'm2_m3_latency.png', 'm6_sensitivity.png', 'm7_lighthouse.png']:
    (EVO / img).write_bytes((TH / 'build' / 'charts' / img).read_bytes())
print('documents written')
