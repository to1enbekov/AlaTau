"""Build the diploma draft DOCX (GOST 7.32) from src/*.md and facts.json.

Usage: python build_thesis.py [--counts build/counts.json]
The page/figure/table counts quoted in the abstract are taken from build/counts.json,
which convert.ps1 + count_pages.py produce after the first pass.
"""
import json, pathlib, shutil, zipfile
from PIL import Image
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

# A fresh checkout has a published copy of the paired illustrations in the
# draft, while the intermediate build/ images are intentionally ignored.
build = TH / 'build'
(build / 'charts').mkdir(parents=True, exist_ok=True)
with Image.open(OUT / 'architecture.png') as diagram:
    diagram.rotate(90, expand=True).save(build / 'architecture_rot.png')
for chart in (OUT / 'evidence').glob('m*.png'):
    if not (build / 'charts' / chart.name).exists():
        shutil.copyfile(chart, build / 'charts' / chart.name)
for i, pair in enumerate(('map_report', 'risk_week', 'group', 'sos'), 2):
    target = build / f'pair_{pair}.png'
    if not target.exists():
        with zipfile.ZipFile(OUT / 'Kanatbek_Nurdos_Chernovik.docx') as previous:
            target.write_bytes(previous.read(f'word/media/image{i}.png'))
        with Image.open(target) as pair_image:
            assert pair_image.size == (1632, 1784), target

facts['shots'] = {k: str(TH.parent / 'screenshots' / 'thesis' / pathlib.Path(p).name) for k, p in facts['shots'].items()}
facts['shotgrid'] = [(facts['shots'][k], c) for k, c in [
    ('landing', 'Landing page'), ('installation', 'Installation'), ('routes', 'Routes'),
    ('weekly', 'Seven-day comparison'), ('reports', 'Reports on a route'), ('checkpoints', 'Checkpoints'),
    ('live', 'Live overview'), ('sos_active', 'Active SOS'), ('emergency', 'Manual emergency'),
    ('first_aid', 'First aid'), ('offline', 'Offline package'), ('moderation', 'Moderation queue'),
    ('statistics', 'Statistics (admin)')]]
inv = facts['inventory'] = [
    ['Diploma draft (≥ 70 %)', 'Kanatbek_Nurdos_Chernovik.docx / .pdf', 'yes'],
    ['Architecture diagram', 'architecture.png, architecture.pdf; Figure 2.1; slide 5', 'yes'],
    ['Presentation (10 + backup slides)', 'Kanatbek_Nurdos_Prezentatsiya.pptx / .pdf', 'yes'],
    ['Project passport (1 page A4)', 'Kanatbek_Nurdos_Pasport.docx / .pdf', 'yes'],
    ['Worksheet A–G', 'Kanatbek_Nurdos_Rabochiy_list.docx / .pdf', 'yes'],
    ['Requirements, tests, defects, measurements', 'evidence/*.xlsx, SQL tests and charts', 'yes'],
    ['Demonstration and backup', 'demo/demo.mp4, demo/crowdsourcing-live.mp4, demo/AlaTau.apk, Demo_script.md', 'yes'],
    ['AI declaration, consent form', 'AI_Declaration.docx, Consent_Form.docx', 'draft, signatures pending'],
    ['Plagiarism report', 'Plagiarism_check.md (instruction)', 'no – to be run by the team'],
]
facts['doc'] = {'pages': counts['pages'], 'figures': counts['figures'], 'tables': counts['tables'], 'refs': '?', 'appendices': 7}

b = Builder(facts, refs)
b.repo = TH.parents[1]
d = b.doc

# ---------------- title page ----------------
def line(text, size=14, bold=False, before=0, after=0, align='center'):
    p = d.add_paragraph()
    p.alignment = {'center': WD_ALIGN_PARAGRAPH.CENTER, 'left': WD_ALIGN_PARAGRAPH.LEFT, 'right': WD_ALIGN_PARAGRAPH.RIGHT}[align]
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.space_before = Pt(before); p.paragraph_format.space_after = Pt(after)
    r = p.add_run(text); r.bold = bold; r.font.size = Pt(size)
    return p

m = facts['meta']
line('MINISTRY OF SCIENCE AND HIGHER EDUCATION OF THE REPUBLIC OF KAZAKHSTAN', 12)
line('INTERNATIONAL INFORMATION TECHNOLOGY UNIVERSITY', 12, True, before=4)
line('Department of Software Engineering', 12, before=4)
line('DIPLOMA PROJECT', 16, True, before=70)
line('Draft for the pre-defence', 13, before=2)
line(m['title_en'], 15, True, before=26)
line(m['title_ru'], 12, before=12)
line(m['title_kz'], 12, before=8)
line('Educational programme 6B06110 Software Engineering', 12, before=26)
line('Done by students of group ' + m['group'] + ':', 13, before=40, align='left')
for t in facts['team']:
    line(f"{t['full']}  ________________", 13, align='left', before=4)
line('Research advisor:', 13, before=16, align='left')
line(f"{m['advisor']}, {m['advisor_position']}  ________________", 13, align='left', before=4)
p = line(m['city_year'], 14, before=60)
p.paragraph_format.keep_with_next = False

# ---------------- body ----------------
src = '\n\n'.join(p.read_text(encoding='utf-8') for p in sorted((TH / 'src').glob('*.md')))
tables = build_tables(facts)
# pre-count references: run a dry expansion to know the number of cited sources
import re
facts['doc']['refs'] = len({k for k in re.findall(r'@(\w+)', src)})
b.render(src, tables, TH / 'src')
assert len(b.cite_order) == facts['doc']['refs'], (len(b.cite_order), facts['doc']['refs'])
unused = [r['key'] for r in refs if r['key'] not in b.cite_order]
out = OUT / 'Kanatbek_Nurdos_Chernovik.docx'
d.core_properties.title = m['title_en']
d.core_properties.author = 'Kanatbek N., Yeldossuly S., Tajibayev A., Tazhgaliyev T.'
d.save(out)
(TH / 'build').mkdir(exist_ok=True)
(TH / 'build' / 'thesis_numbers.json').write_text(json.dumps({'fig': b.fig_n, 'tab': b.tab_n, 'eq': b.eq_n, 'cite_order': b.cite_order, 'unused_refs': unused}, indent=1), encoding='utf-8')
print('saved', out, '| refs cited', len(b.cite_order), '| unused', unused, '| figures', sum(1 for k in b.fig_n), '| tables', len(b.tab_n))
