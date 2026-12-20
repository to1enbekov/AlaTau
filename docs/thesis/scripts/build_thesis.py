"""Build the diploma draft DOCX in the IITU pre-defence format (BirDen sample) from src/*.md and facts.json.

Usage: python build_thesis.py [--counts build/counts.json]
The page/figure/table counts quoted in the abstract are taken from build/counts.json,
which convert.ps1 + count_pages.py produce after the first pass.
"""
import json, pathlib, sys
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.shared import Cm, Pt
from docxgen import Builder
from tables import build_tables

TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
OUT.mkdir(exist_ok=True)
facts = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
refs = json.loads((TH / 'references.json').read_text(encoding='utf-8'))
counts_file = TH / 'build' / 'counts.json'
counts = json.loads(counts_file.read_text(encoding='utf-8')) if counts_file.exists() else facts.get('doc_counts', {'pages': '?', 'figures': '?', 'tables': '?'})
from acceptance import reconcile
reconcile(facts)

# intermediate images (build/ is not versioned): rotated architecture and paired screenshots
from PIL import Image, ImageDraw, ImageFont
build = TH / 'build'
build.mkdir(exist_ok=True)
with Image.open(OUT / 'architecture.png') as diagram:
    diagram.rotate(90, expand=True).save(build / 'architecture_rot.png')
try:
    _font = ImageFont.truetype('arial.ttf', 44)
except OSError:
    _font = ImageFont.load_default()
for a_, b_, name in (('map', 'report_form', 'pair_map_report.png'), ('risk', 'weekly', 'pair_risk_week.png'),
                     ('group', 'checkpoints', 'pair_group.png'), ('sos', 'sos_active', 'pair_sos.png')):
    A_, B_ = Image.open(facts['shots'][a_]).convert('RGB'), Image.open(facts['shots'][b_]).convert('RGB')
    gap = 60; H_ = max(A_.height, B_.height)
    im = Image.new('RGB', (A_.width + B_.width + gap, H_ + 80), 'white'); im.paste(A_, (0, 0)); im.paste(B_, (A_.width + gap, 0))
    dr = ImageDraw.Draw(im)
    for x_, lab, w_ in ((0, 'a)', A_.width), (A_.width + gap, 'b)', B_.width)):
        dr.text((x_ + w_ // 2, H_ + 20), lab, fill='black', font=_font, anchor='ma')
        dr.rectangle([x_, 0, x_ + w_ - 1, H_ - 1], outline=(200, 200, 200), width=3)
    im.save(build / name)

facts['shotgrid'] = [(facts['shots'][k], c) for k, c in [
    ('landing', 'Landing page'), ('installation', 'Installation'), ('routes', 'Routes'),
    ('weekly', 'Seven-day comparison'), ('reports', 'Reports on a route'), ('checkpoints', 'Checkpoints'),
    ('live', 'Live overview'), ('sos_active', 'Active SOS'), ('emergency', 'Manual emergency'),
    ('first_aid', 'First aid'), ('offline', 'Offline package'), ('moderation', 'Moderation queue'),
    ('statistics', 'Statistics (admin)')]]
inv = facts['inventory'] = [
    ['Diploma draft (≥ 70 %)', 'AlaTau_Diploma_Project_Report_Predefense.docx / .pdf (copy: Kanatbek_Nurdos_Chernovik)', 'yes'],
    ['Requirements specification (RU)', 'AlaTau — Дипломный проект и спецификация требований.docx / .pdf', 'yes'],
    ['Architecture diagram', 'architecture.png, architecture.pdf; Figure <<fig:arch>>; slide 6', 'yes'],
    ['Presentation (12 + 8 backup slides)', 'AlaTau_presentation_predefence.pptx / .pdf (copy: Kanatbek_Nurdos_Prezentatsiya)', 'yes'],
    ['Worksheet А–Ж and project passport EN/RU', 'Рабочий_лист_дипломка_заполнено.docx / .pdf; Рабочий_лист_распечатать.pdf (copy: Kanatbek_Nurdos_Pasport)', 'yes'],
    ['Requirements, tests, defects, measurements', 'evidence/*.xlsx, charts', 'yes'],
    ['Demonstration and backup', 'demo/demo.mp4, demo/crowdsourcing-live.mp4, demo/AlaTau.apk, Demo_script.md', 'yes'],
    ['AI declaration, consent form', 'AI_Declaration.docx, Consent_Form.docx', 'draft, signatures pending'],
    ['Plagiarism report', 'Plagiarism_check.md (instruction)', 'no – to be run by the team'],
]
facts['doc'] = {'pages': counts['pages'], 'figures': counts['figures'], 'tables': counts['tables'], 'refs': '?', 'appendices': 7}

b = Builder(facts, refs, template=str(TH / 'templates' / 'iitu_report_template.docx'))
b.repo = TH.parents[1]
d = b.doc
from docx.enum.table import WD_TABLE_ALIGNMENT
from docxgen import table_borders, fix_table_width, no_borders

m = facts['meta']
TBF = '[TO BE FILLED BY THE TEAM]'
TEAM = [t['full'] for t in facts['team']]


def line(text, size=14, bold=False, before=0, after=0, align='center', caps=False):
    p = d.add_paragraph()
    p.alignment = {'center': WD_ALIGN_PARAGRAPH.CENTER, 'left': WD_ALIGN_PARAGRAPH.LEFT, 'right': WD_ALIGN_PARAGRAPH.RIGHT,
                   'justify': WD_ALIGN_PARAGRAPH.JUSTIFY}[align]
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(before); p.paragraph_format.space_after = Pt(after)
    for i, part in enumerate(text.split('**')):
        if part:
            r = p.add_run(part.upper() if caps else part); r.bold = bold or (i % 2 == 1); r.font.size = Pt(size)
    return p


def sign(name, size=14, before=4, date=True, compact=False):
    """name ................ ____________ (signature) – like the IITU sample."""
    t = d.add_table(rows=1, cols=2); no_borders(t)
    fix_table_width(t, [9.0, 7.0])
    c0, c1 = t.rows[0].cells
    p = c0.paragraphs[0]; p.paragraph_format.first_line_indent = Cm(0); p.paragraph_format.space_before = Pt(before)
    p.add_run(name).font.size = Pt(size)
    if date:
        q = c0.add_paragraph(); q.paragraph_format.first_line_indent = Cm(0)
        q.add_run('«____» ______________ 2027').font.size = Pt(size)
    p = c1.paragraphs[0]; p.paragraph_format.first_line_indent = Cm(0); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(before)
    p.add_run('____________________').font.size = Pt(size)
    c0.width, c1.width = Cm(9.0), Cm(7.0)
    if compact:
        p.add_run('  (signature)').font.size = Pt(9)
        return
    q = c1.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.first_line_indent = Cm(0)
    r = q.add_run('(signature)'); r.font.size = Pt(9)


def grid(rows, widths, size=12, header=True):
    t = d.add_table(rows=len(rows), cols=len(rows[0])); table_borders(t); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            c = t.cell(i, j); p = c.paragraphs[0]; p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.0
            if header and i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(str(v)); r.font.size = Pt(size); r.bold = header and i == 0
            c.width = Cm(widths[j])
    fix_table_width(t, widths)
    return t


def bullet(text, size=14):
    p = d.add_paragraph(); p.paragraph_format.left_indent = Cm(1.0); p.paragraph_format.first_line_indent = Cm(-0.5)
    p.paragraph_format.space_after = Pt(2); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run('•  ' + text).font.size = Pt(size)


FACULTY = 'Faculty of Digital Technologies, Creative Industries, and Business'
DEPT = 'Department of Computer Engineering'
# ---- page 1: title page
line('Ministry of Science and Higher Education of the Republic of Kazakhstan', caps=True)
line('International Information Technology University', caps=True, before=12)
line(FACULTY, caps=True, before=12)
line(m['title_en'], 16, True, before=150)
line('DIPLOMA PROJECT', 16, True, before=24)
line('Educational program: Software Engineering', 14, True, before=12)
line('Almaty 2027', 14, before=230)
# ---- page 2: second title page
p = line('Ministry of Science and Higher Education of the Republic of Kazakhstan', caps=True); p.paragraph_format.page_break_before = True
line('International Information Technology University', caps=True, before=12)
line(DEPT, caps=True, before=12)
for t_, b_ in (('Approved', True), ('Head of Department,', False), (TBF, False), ('______________________', False), ('«_____» ____________ 2027', False)):
    q = line(t_, 14, b_, before=(30 if t_ == 'Approved' else 2), align='left'); q.paragraph_format.left_indent = Cm(9)
line('DIPLOMA PROJECT', 14, True, before=36)
line(m['title_en'], 14, True, before=10)
line('Educational program: Software Engineering', 14, before=10)
line('Done by:', 14, before=18, align='left')
for n in TEAM:
    sign(n)
line('Research advisor:', 14, before=8, align='left')
sign(f"{m['advisor']} {TBF}")
line('Almaty 2027', 14, before=24)
# ---- page 3: assignment
p = line('International Information Technology University', 14); p.paragraph_format.page_break_before = True
line(FACULTY, 14); line(DEPT, 14); line('Major: Software Engineering', 14)
line('Diploma Project Assignment', 14, True, before=12, after=8)
line('Students', 14, align='left'); line('**' + ', '.join(TEAM) + '**', 14, align='left', after=6)
line('Diploma project topic', 14, align='left'); line('**' + m['title_en'] + '**', 14, align='left', after=6)
line('Approved by IITU order № ______ dated «____» ______________ 2027', 14, align='left', after=6)
line('Diploma project submission date «____» ______________ 2027', 14, align='left', after=6)
line('Diploma project initial data', 14, align='left')
for x in ['Safety problems of mountain hiking in the Ile-Alatau near Almaty and requirements of hikers, group leaders and moderators.',
          'Existing approaches to crowdsourced hazard reporting, group monitoring and offline mobile applications.',
          'A software prototype built with React, Capacitor and Supabase (PostgreSQL, PostGIS, Realtime, Edge Functions).']:
    bullet(x)
line('Details of computations and explanations (list of issues due to be addressed)', 14, align='left', before=6)
for x in ['Analyse safety information problems of mountain tourism and existing software solutions.',
          'Define functional and non-functional requirements with measurable thresholds (SRS R-01…R-16).',
          'Design the system architecture, the data model and the access rules.',
          'Implement hazard reports with lifetime and reputation, group coordination, escalation of a missed return time, SOS and the offline queue.',
          'Design a transparent risk index for a route and date.',
          'Test the prototype, measure delivery times with repetitions against a baseline and document limitations.']:
    bullet(x)
line('CD containing the digital version of diploma paper and attachments', 14, align='left', before=6)
bullet('Digital version of the diploma paper, source code, database migrations, measurement data and test results.')
p = line('Consultations on Diploma Project (with related Project Chapters named)', 14, align='left', before=10, after=4); p.paragraph_format.page_break_before = True
grid([['Consultant', 'Name', 'Assignment given', 'Assignment received'], ['English Language Consultant', '', '', ''], ['Compliance Monitor', '', '', '']], [5.0, 4.0, 3.5, 3.5])
line('Date «____» ______________ 2027', 14, before=10, align='left')
line(f"Research Supervisor: {m['advisor']}", 14, before=6, align='left')
line('____________________ (signature)', 14, align='left')
line('Assignment received by:', 14, before=10, align='left')
for n in TEAM:
    sign(n, before=2, date=False)
# ---- page 5: writing schedule (dates from the team's earlier draft)
p = line('Diploma Project Writing Schedule', 14, True); p.paragraph_format.page_break_before = True
line('Title: **' + m['title_en'] + '**', 14, align='justify', before=8, after=8)
grid([['№', 'Assignment', 'Submission date'],
      ['1.', 'Creation of the Diploma Project writing schedule', 'November 2026'],
      ['2.', 'Collection, study, processing, analysing and generalising data', 'November – December 2026'],
      ['3.', 'Drafting and submission to the Research Supervisor (Introduction, Section 1, Section 2, Conclusion)', 'January – February 2027'],
      ['4.', 'Submission of the Chapter «Economic Effectiveness of the Diploma Project» to the Consultant', 'March 2027'],
      ['5.', "Revision of the Diploma Project with due consideration of the Research Supervisor's comments", 'January – April 2027'],
      ['6.', 'Submission of the completed Diploma Project to the Research Supervisor', 'April 2027'],
      ['7.', 'Pre-defence', 'Department schedule'],
      ['8.', 'Submission of the completed Diploma Project to the English Language Consultant', 'April 2027'],
      ['9.', 'Submission of the Diploma Project to the Compliance Monitor', 'April – May 2027'],
      ['10.', 'Submission of the Diploma Project for the plagiarism check', 'Academic calendar'],
      ['11.', 'Submission to the Reviewer for approval', 'Department schedule'],
      ['12.', 'Diploma Project defense', '2027, department schedule']], [1.2, 10.8, 4.5], size=12)
line('', 14, before=6)
for n in TEAM:
    sign('Student: ' + n, before=2, date=False, compact=True)
sign(f"Research Supervisor: {m['advisor']}", before=2, date=False, compact=True)
line('Date «____» ______________ 2027', 14, before=6, align='left')
b.front_section_break()

# ---------------- body ----------------
src = '\n\n'.join(p.read_text(encoding='utf-8') for p in sorted((TH / 'src').glob('*.md')))
tables = build_tables(facts)
# pre-count references: run a dry expansion to know the number of cited sources
import re
facts['doc']['refs'] = len({k for k in re.findall(r'@(\w+)', src)})
b.render(src, tables, TH / 'src')
assert len(b.cite_order) == facts['doc']['refs'], (len(b.cite_order), facts['doc']['refs'])
unused = [r['key'] for r in refs if r['key'] not in b.cite_order]
out = OUT / 'AlaTau_Diploma_Project_Report_Predefense.docx'
d.core_properties.title = m['title_en']
d.core_properties.author = 'Kanatbek N., Yeldossuly S., Tajibayev A., Tazhgaliyev T.'
d.save(out)
(TH / 'build').mkdir(exist_ok=True)
(TH / 'build' / 'thesis_numbers.json').write_text(json.dumps({'fig': b.fig_n, 'tab': b.tab_n, 'eq': b.eq_n, 'cite_order': b.cite_order, 'unused_refs': unused}, indent=1), encoding='utf-8')
print('saved', out, '| refs cited', len(b.cite_order), '| unused', unused, '| figures', sum(1 for k in b.fig_n), '| tables', len(b.tab_n))
