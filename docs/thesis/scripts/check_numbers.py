"""Check that every number in the package documents exists in facts.json.

Extracts text from the draft, slides (+ notes), passport, worksheet, AI declaration, evidence XLSX and
markdown files, removes identifiers (R-05, T-11, Figure 2.1, Table 5.2, equation numbers, dates, URLs,
section numbers, list numbering) and compares every remaining number with the set of numbers that occur
in facts.json and references.json. Writes build/number_check.md and exits 1 on unknown numbers.
"""
import json, re, sys, pathlib
import docx, openpyxl
from pptx import Presentation

TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
facts_txt = (TH / 'facts.json').read_text(encoding='utf-8')
refs_txt = (TH / 'references.json').read_text(encoding='utf-8')
NUM = re.compile(r'(?<![\w.])[−-]?\d+(?:[.,]\d+)?')
from verify_acceptance import check


def norm(n):
    n = n.replace(',', '.').replace('−', '-').lstrip('+')
    try:
        v = float(n)
    except ValueError:
        return None
    return v


known = set()
for t in (facts_txt, refs_txt):
    for tok in NUM.findall(t):
        v = norm(tok)
        if v is not None:
            known.add(abs(v)); known.add(round(abs(v), 2))


def strip_ids(t):
    t = t.replace('\u00a0', ' ')
    t = re.sub(r'https?://\S+', ' ', t)
    t = re.sub(r'\b10\.\d{4,}/\S+', ' ', t)                                  # DOIs
    t = re.sub(r'\b[RTMD]-\d+[a-z]?\b', ' ', t)                               # requirement/test/measurement/defect ids
    t = re.sub(r'\b(?:Figure|Table|Listing|Chapter|Sections?\s+\d+\.\d+,|Section|Sections|Ch\.|Appendix|Equation|Figures|Tables|items?)\s+[A-Z]?\d+(?:\.\d+)*(?:[–-][A-Z]?\d+(?:\.\d+)*)?', ' ', t)
    t = re.sub(r'\(\d+\.\d+\)', ' ', t)                                       # equation numbers
    t = re.sub(r'(?:^|\s)\d+(?:\.\d+)*\.\s(?=[A-ZА-ЯЁ])', ' ', t)                 # RU headings "2.1. Title"
    t = re.sub(r'\b(?:Subsection|Subsections|разделе|раздела|раздел|рисунок|рисунке|подразделе)\s+\d+(?:\.\d+)*', ' ', t)
    t = re.sub(r'\b(?:and|,)\s*\d+\.\d+(?=\s+(?:compare|of|show|\[))', ' ', t)          # "Tables 3.2 and 3.3 compare"
    t = re.sub(r'Ch\.\s*\d+(?:\.\d+)?(?:,\s*\d+\.\d+)*', ' ', t)
    t = re.sub(r'\b(?:returns?|return)\s+(?:20[01]|40[0-9]|429|50[0-3])\b|\b(?:20[01]|40[0-9]|429|50[0-3])\s+(?:for|when|with)\b|\b(?:401|403|405|409|429|503)\b(?=[;,.]|\s/)', ' ', t)  # HTTP status codes
    t = re.sub(r'#[0-9A-Fa-f]{6}\b|GPT-\d+(?:\.\d+)?|SHA-256', ' ', t)
    t = re.sub(r'\b\d{1,2}\.\d{1,2}\.\d{4}\b', ' ', t)                        # dates 23.12.2025
    t = re.sub(r'\b\d{4}-\d{2}-\d{2}\b', ' ', t)
    t = re.sub(r'\b(19|20)\d{2}\b', ' ', t)                                   # years
    t = re.sub(r'\b\d{1,2}:\d{2}(?:[–-]\d{1,2}:\d{2})?\b', ' ', t)            # times
    t = re.sub(r'\b(?:v|version )\d+\.\d+\.\d+\b', ' ', t)
    t = re.sub(r'\b\d+\.\d+\.\d+\b', ' ', t)                                  # versions
    t = re.sub(r'^\s*(?:\d+(?:\.\d+)*)\s+(?=[A-ZА-ЯЁ])', ' ', t, flags=re.M)  # headings "2.3 Title", list numbers
    t = re.sub(r'^\s*\d+[.)]\s', ' ', t, flags=re.M)
    t = re.sub(r'\b(?:RFC|ISO/IEC/IEEE|ISO/IEC|IEC|GOST|ГОСТ)\s*\d+(?::\d+)?', ' ', t)
    t = re.sub(r'\b6B\d+\b|\bIT\d-\d+\b|\b[0-9a-f]{7,40}\b', ' ', t)          # programme code, group, commits
    t = re.sub(r'\[\d+(?:[–,]\s?\d+)*\]', ' ', t)                              # citations
    t = re.sub(r'\b(?:p95|p\.|P\.|Vol\.|No\.|Art\.)\b', ' ', t)
    t = re.sub(r'\b\d+(?:\.\d+)?\s?(?:px|KiB|MB)\b', lambda m: m.group(0), t)
    return t


# numbers that are part of language or generic notation, not facts
GENERIC = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 100, 112, 15, 30, 95, 60, 70, 12, 24, 3.0}


def docx_text(p, skip_after=None):
    d = docx.Document(p)
    parts = []
    stop = False
    for para in d.paragraphs:
        if skip_after and any(para.text.strip().startswith(s) for s in skip_after):
            stop = True
        if para.style.name.startswith('Heading 1') and stop and not any(para.text.strip().startswith(s) for s in skip_after):
            stop = False
        if not stop and not para.style.name.lower().startswith('toc'):
            parts.append(para.text)
    for t in d.tables:
        for row in t.rows:
            for c in row.cells:
                if 'GostCode' not in (c.paragraphs[0].style.name if c.paragraphs else ''):
                    parts.append(c.text)
    return '\n'.join(parts)


def pptx_text(p):
    prs = Presentation(p)
    out = []
    for s in prs.slides:
        for sh in s.shapes:
            if sh.has_text_frame:
                out.append(sh.text_frame.text)
            if sh.has_table:
                for r in sh.table.rows:
                    for c in r.cells:
                        out.append(c.text)
        out.append(s.notes_slide.notes_text_frame.text)
    return '\n'.join(out)


docs = {
    'Report.docx': docx_text(OUT / 'AlaTau_Diploma_Project_Report_Predefense.docx', skip_after=['REFERENCES', 'APPENDIX E']),
    'Presentation.pptx': pptx_text(OUT / 'AlaTau_presentation_predefence.pptx'),
    'Presentation_EN.pptx': pptx_text(OUT / 'AlaTau_presentation_predefence_EN.pptx'),
    'Speech_Defence.md': (OUT / 'Speech_Defence.md').read_text(encoding='utf-8'),
    'Speech_Defence_EN.md': (OUT / 'Speech_Defence_EN.md').read_text(encoding='utf-8'),
    'speech_parts/*.md': '\n'.join(x.read_text(encoding='utf-8') for x in sorted((OUT / 'speech_parts').glob('*.md'))),
    'Specification.docx': docx_text(OUT / 'AlaTau — Дипломный проект и спецификация требований.docx'),
    'Worksheet.docx': docx_text(OUT / 'Рабочий_лист_дипломка_заполнено.docx'),
    'AI_Declaration.docx': docx_text(OUT / 'AI_Declaration.docx'),
    'Demo_script.md': (OUT / 'Demo_script.md').read_text(encoding='utf-8'),
}
wb = openpyxl.load_workbook(OUT / 'evidence' / 'Measurements.xlsx')
docs['Measurements.xlsx (Summary)'] = '\n'.join(' '.join(str(c.value) for c in row if c.value is not None) for row in wb['Summary'].iter_rows())

problems, totals = [], {}
for name, text in docs.items():
    t = strip_ids(text)
    n = 0
    for m in NUM.finditer(t):
        v = norm(m.group(0))
        if v is None:
            continue
        n += 1
        a = abs(v)
        if a in GENERIC or a in known or round(a, 2) in known:
            continue
        ctx = t[max(0, m.start() - 50):m.end() + 30].replace('\n', ' ')
        problems.append((name, m.group(0), ctx))
    totals[name] = n

# cross-document consistency of key values
facts = json.loads(facts_txt)
f = facts
checks = [('M-1 median', f['m']['M1']['median']), ('M-1 p95', f['m']['M1']['p95']), ('polling median', f['m']['M1']['base_median']),
          ('ratio', f['m']['M1']['ratio']), ('readiness', f['readiness']['total'] + ' %'), ('offline delivered', f['m']['M4']['delivered'])]
presence = []
for label, val in checks:
    row = [label, val] + [('yes' if val.replace(' ', '') in docs[d].replace(',', '.').replace(' ', '').replace('\u00a0', '') else '–') for d in ['Report.docx', 'Presentation.pptx', 'Specification.docx', 'Worksheet.docx']]
    presence.append(row)

L = ['# Number consistency check', '', 'Every number in the documents was compared with the numbers in facts.json (and references.json for bibliographic data).', '',
     '| Document | Numbers checked | Unknown |', '|---|---:|---:|']
for name in docs:
    L.append(f"| {name} | {totals[name]} | {sum(1 for p in problems if p[0] == name)} |")
L += ['', '## Key values present in each document', '', '| Value | facts.json | Report | Slides | Specification | Worksheet |', '|---|---|---|---|---|---|']
L += ['| ' + ' | '.join(map(str, r)) + ' |' for r in presence]
if problems:
    L += ['', '## Unknown numbers', '', '| Document | Number | Context |', '|---|---|---|'] + [f"| {a} | {b} | {c.strip()} |" for a, b, c in problems]
L += check(facts, OUT, docs)
(TH / 'build').mkdir(exist_ok=True)
(TH / 'build' / 'number_check.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
print('\n'.join(L[:12]))
for p in problems[:80]:
    print('UNKNOWN', p)
sys.exit(1 if problems else 0)
