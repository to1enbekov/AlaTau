"""Check matching IDs, outcomes, trace links, section 6 Г and the Office exports."""
import json
import re
import subprocess
from copy import deepcopy
from pathlib import Path

import docx
import openpyxl
from pptx import Presentation
from acceptance import reconcile


def compact(s):
    return re.sub(r'\s+', '', str(s)).replace('\u00ad', '').replace('\u2011', '-')


def tables(path):
    return [[[c.text for c in r.cells] for r in tb.rows] for tb in docx.Document(path).tables]


def find(tbs, header, count):
    matches = [t for t in tbs if t[0][:len(header)] == header and len(t) == count + 1]
    assert len(matches) == 1, (header, count, len(matches))
    return matches[0][1:]


def pages(pdf):
    raw = subprocess.check_output(['pdftotext', '-raw', '-enc', 'UTF-8', str(pdf), '-'])
    return [compact(p) for p in raw.decode('utf-8').rstrip().split('\f')]


def check(f, out, docs):
    assert reconcile(deepcopy(f)) == f, 'Inconsistent acceptance summary or readiness'
    root = out.parent.parents[1]
    prefix = 'Kanatbek_Nurdos_'
    reqs, cases = f['requirements'], f['testcases']
    rd = f['readiness']
    draft = tables(out / (prefix + 'Chernovik.docx'))
    sheet = tables(out / (prefix + 'Rabochiy_list.docx'))
    srs = find(draft, ['ID', 'Priority'], len(reqs))
    statuses = find(draft, ['ID', 'Capability'], len(reqs))
    trace = find(draft, ['ID', 'Component'], len(reqs))
    tests = find(draft, ['ID', 'Req.'], len(cases))
    summary = find(draft, ['Requirement group'], len(reqs) + 1)
    assert summary[-1] == ['Total', str(len(cases)), str(f['tests']['passed']), str(f['tests']['by_status']['not run'])]
    mappings = [find(ts, ['Requirement'], len(reqs)) for ts in (draft, sheet)]

    def workbook(name):
        wb = openpyxl.load_workbook(out / 'evidence' / (name + '.xlsx'), read_only=True, data_only=True)
        rows = list(wb.active.values)[1:]
        wb.close()
        return rows

    xr, xt = workbook('Requirements_matrix'), workbook('Test_cases')
    assert (len(xr), len(xt)) == (len(reqs), len(cases))
    pres = Presentation(out / (prefix + 'Prezentatsiya.pptx'))
    assert len(pres.slides) == 16
    backup = []
    for slide in list(pres.slides)[10:12]:
        tb, = [shape.table for shape in slide.shapes if shape.has_table]
        backup.extend([[c.text for c in row.cells] for row in list(tb.rows)[1:]])
    assert len(backup) == len(reqs)
    for i, r in enumerate(reqs):
        rid, name, status = r['id'], r['name'], r['status']
        assert list(map(compact, srs[i])) == [compact(r[k]) for k in ('id', 'priority', 'name', 'component', 'criterion')], rid
        assert [statuses[i][k] for k in (0, 1, 3)] == backup[i] == [rid, name, status], rid
        assert trace[i][0] == rid and trace[i][-1] == status, rid
        assert [xr[i][j] for j in (0, 2, 5, 8)] == [rid, name, r['tests'], status], rid
        for row in (trace[i], mappings[0][i], mappings[1][i]):
            assert row[0].split()[0] == rid and re.findall(r'T-\d\d', row[2]) == r['tests'].split(', '), (rid, row)
        group = [t['status'] for t in cases if t['req'] == rid]
        assert summary[i][0].split()[0] == rid
        assert list(map(int, summary[i][1:])) == [len(group), group.count('pass'), group.count('not run')], rid
    for i, t in enumerate(cases):
        assert tests[i] == [t[k] for k in ('id', 'req', 'scenario', 'expected', 'actual', 'status')], t['id']
        assert xt[i] == tuple(t[k] for k in ('id', 'req', 'scenario', 'steps', 'expected', 'actual', 'status')), t['id']
    for ts in (draft, sheet):
        for table in [t for t in ts if t[0][:2] == ['Section', 'Weight, %']]:
            assert len(table) == len(rd['sections']) + 2 and table[-1][3] == rd['total_exact']
            for row, sec in zip(table[1:], rd['sections']):
                assert row[1:4] == [str(sec[k]) for k in ('weight', 'ready', 'contrib')], row

    pdfs = {n: pages(out / (prefix + n + '.pdf')) for n in ('Chernovik', 'Prezentatsiya', 'Pasport', 'Rabochiy_list')}
    draft_pdf, slides = pdfs['Chernovik'], pdfs['Prezentatsiya']
    assert len(draft_pdf) == f['doc_counts']['pages'] and len(slides) == len(pres.slides)
    assert len(pdfs['Pasport']) == 1
    for n, unit in enumerate(('pages', 'с.', 'беттен'), 1):
        assert str(len(draft_pdf)) + unit in draft_pdf[n], unit
    def page_of(title):
        return next(i for i, p in enumerate(draft_pdf, 1) if p.startswith(str(i) + compact(title)))
    start, finish = page_of('5 VERIFICATION AND RESULTS'), page_of('CONCLUSION')
    chapter = ''.join(draft_pdf[start-1:finish-1])
    for term in ('trail_private.maintenance()', 'R-16, T-31', 'It sent no real messages.', 'notification queue only', '15 minutes', f['req']['brief'], f['tests']['brief']):
        assert compact(term) in chapter, term
    for n in ('Chernovik', 'Pasport', 'Rabochiy_list'):
        for term in (f['req']['brief'], f['tests']['brief'], 'T-31', 'R-16', rd['total_exact']):
            assert compact(term) in ''.join(pdfs[n]), (n, term)
    for n, terms in {4: ['16 requirements', 'R-16', '15 min'], 5: ['R-16 queue'], 7: [rd['total_exact']+'%'],
                     8: ['29 of 32 acceptance tests passed', '3 not run', 'T-03', 'T-30', 'T-32'],
                     10: ['13 of 16 requirements', 'partially met', 'R-01 and R-12', 'not verified', 'R-15'],
                     11: ['R-01', 'partially met'], 12: ['R-12', 'partially met', 'R-15', 'not verified', 'R-16']}.items():
        for term in terms:
            assert compact(term) in slides[n-1], (n, term)
    for rid, name, status in backup:
        assert compact(rid + name + status) in slides[10] + slides[11], rid
    for key, text in {**docs, **{k+'.pdf': ''.join(v) for k, v in pdfs.items()}}.items():
        assert not re.search(r'(?<!\d)(?:fifteenrequirements|15requirements|28(?:/|of)30(?:acceptance)?tests|30(?:acceptancetests|testcases)|R-01toR-15)', compact(text), re.I), key
    sql_dir = out / 'evidence' / 'sql'
    results = json.loads((sql_dir / 'sql-checks.json').read_text(encoding='utf-8'))
    assert results == json.loads((root / 'docs/evidence/sql-checks.json').read_text(encoding='utf-8'))
    assert any((r['test_id'], r['requirement'], r['result']) == ('T-31', 'R-16', 'pass') for r in results['tests'])
    for r in results['tests']:
        source = root / r['file']
        assert (sql_dir / source.name).read_text(encoding='utf-8') == source.read_text(encoding='utf-8')
    return [
        '', '## Acceptance and exported files', '',
        f"Evidence revision `{f['meta']['commit']}`, release {f['meta']['version']}. Checked against the stored test outcomes.",
        '', f['req']['brief'], '', f['tests']['brief'], '',
        'The SRS, component mappings, status table, traceability matrix, worksheet, Excel records and backup slides agree by ID.',
        'T-31 passed for R-16 at the notification queue. The SQL test covered both thresholds, retries and return cancellation. It sent no real messages.',
        '', f"Draft PDF, {len(draft_pdf)} pages. Chapter 5 covers pages {start}–{finish-1}. The passport fits on one page.",
        'The presentation PDF has 16 slides. Checks cover slides 4, 5, 7, 8, 10 and the status tables on 11–12.',
        '', '## Weighted readiness under section 6 Г', '',
        '| Section | Weight, % | Completion, % | Contribution, points |', '|---|---:|---:|---:|',
        *[f"| {s['name']} | {s['weight']} | {s['ready']} | {s['contrib']} |" for s in rd['sections']],
        f"| **Total** | **100** | | **{rd['total_exact']}** |", '',
        f"Sum of weight × completion ÷ 100 = {rd['total_exact']} %, rounded to {rd['total']} %."
    ]
