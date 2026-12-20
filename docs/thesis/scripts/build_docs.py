"""Passport, worksheet, AI declaration, consent form and evidence files (DOCX/XLSX)."""
import json, pathlib, csv
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Cm, Pt, RGBColor
from docxgen import table_borders, set_cell_shading, fix_table_width, keep_row_together, set_repeat_header
from acceptance import reconcile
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


# ---------------- AI declaration ----------------
d = new_doc(size=12)
para(d, 'DECLARATION ON THE USE OF AI TOOLS', 14, True, 'c', 4)
para(d, f"Diploma project: {meta['title_en']}", 11, False, 'c', 2)
para(d, f"Authors: Kanatbek N., Yeldossuly S., Tajibayev A., Tazhgaliyev T. · group {meta['group']} · {meta['city_year']}", 11, False, 'c', 10)
ai = json.loads(json.dumps(f))  # copy
rows = [['Item', 'Declaration']] + [
    ['AI tools used', 'GPT-6.3 Astra (code agent in OpenAI Codex): application code, database migrations, automated tests, measurement scripts, repository documentation (SRS, traceability, test cases, defect log, AI usage log). Claude (Anthropic, via Claude Code): draft text of the explanatory note, presentation, project passport, worksheet, this declaration and the consent template; search and verification of references; formatting scripts.'],
    ['Purpose by area', 'Codex also updated the R-16 evidence and checked the cross-document totals; Claude rebuilt the documents on the IITU templates. Code: implementation according to the team\'s briefs (stages 1–4). Text: drafting and editing in English on the basis of the team\'s earlier draft and the measured data. Sources: search and automatic verification (Crossref, HTTP status, manual browser check where blocked). Review: consistency checks of numbers between documents.'],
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
