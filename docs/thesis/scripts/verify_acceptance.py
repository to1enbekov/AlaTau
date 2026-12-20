"""Cross-document check of IDs, statuses, test links, section 6 Г and the PDF exports
(adapted from Codex's checker to the IITU-template documents)."""
import json
import re
import subprocess
from copy import deepcopy

import docx
import openpyxl
from pptx import Presentation
from acceptance import reconcile

REPORT = 'AlaTau_Diploma_Project_Report_Predefense'
SPEC = 'AlaTau — Дипломный проект и спецификация требований'
SHEET = 'Рабочий_лист_дипломка_заполнено'
PRINT = 'Рабочий_лист_распечатать'
PRES = 'AlaTau_presentation_predefence'
RU = {'met': 'выполнено', 'partially met': 'частично', 'not verified': 'не проверено'}


def compact(s):
    return re.sub(r'\s+', '', str(s)).replace('\u00ad', '').replace('\u2011', '-').replace('\u00a0', '')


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
    reqs, cases, rd = f['requirements'], f['testcases'], f['readiness']
    report, spec, sheet = tables(out / (REPORT + '.docx')), tables(out / (SPEC + '.docx')), tables(out / (SHEET + '.docx'))
    srs = find(report, ['ID', 'Priority'], len(reqs))
    statuses = find(report, ['ID', 'Capability', 'Observed result'], len(reqs))
    trace = find(report, ['ID', 'Component'], len(reqs))
    tests = find(report, ['ID', 'Req.'], len(cases))
    summary = find(report, ['Requirement group'], len(reqs) + 1)
    assert compact(summary[-1]) == compact(['Total', str(len(cases)), str(f['tests']['passed']), str(f['tests']['by_status']['not run'])])
    rmap = find(report, ['Requirement'], len(reqs))
    spec_rows = find(spec, ['ID', 'Приоритет'], len(reqs))
    sheet_map = find(sheet, ['Требование (R-…)'], len(reqs))

    def workbook(name):
        wb = openpyxl.load_workbook(out / 'evidence' / (name + '.xlsx'), read_only=True, data_only=True)
        rows = list(wb.active.values)[1:]
        wb.close()
        return rows

    xr, xt = workbook('Requirements_matrix'), workbook('Test_cases')
    assert (len(xr), len(xt)) == (len(reqs), len(cases))
    def backup_rows(path, head):
        rows = []
        for slide in Presentation(path).slides:
            tbs = [s.table for s in slide.shapes if s.has_table]
            if tbs and all([c.text for c in t.rows[0].cells] == head for t in tbs):
                for t in tbs:
                    rows.extend([[c.text for c in row.cells] for row in list(t.rows)[1:]])
        return rows
    pres = Presentation(out / (PRES + '.pptx'))
    backup = backup_rows(out / (PRES + '_EN.pptx'), ['ID', 'Capability', 'Status'])
    backup_ru = backup_rows(out / (PRES + '.pptx'), ['ID', 'Требование', 'Статус'])
    assert len(backup) == len(backup_ru) == len(reqs), (len(backup), len(backup_ru))
    for i, r in enumerate(reqs):
        rid, name, status = r['id'], r['name'], r['status']
        assert list(map(compact, srs[i])) == [compact(r[k]) for k in ('id', 'priority', 'name', 'component', 'criterion')], rid
        assert [statuses[i][0], statuses[i][1], statuses[i][3]] == backup[i] == [rid, name, status], rid
        assert backup_ru[i] == [rid, name, RU[status]], rid
        assert trace[i][0] == rid and trace[i][-1] == status, rid
        assert spec_rows[i][0] == rid and spec_rows[i][-1] == RU[status], rid
        assert [xr[i][j] for j in (0, 2, 5, 8)] == [rid, name, r['tests'], status], rid
        for row in (trace[i], rmap[i], sheet_map[i]):
            assert row[0].split()[0] == rid and re.findall(r'T-\d\d', row[2]) == r['tests'].split(', '), (rid, row)
        group = [t['status'] for t in cases if t['req'] == rid]
        assert summary[i][0].split()[0] == rid
        assert list(map(int, summary[i][1:])) == [len(group), group.count('pass'), group.count('not run')], rid
    for i, t in enumerate(cases):
        assert tests[i] == [t[k] for k in ('id', 'req', 'scenario', 'expected', 'actual', 'status')], t['id']
        assert xt[i] == tuple(t[k] for k in ('id', 'req', 'scenario', 'steps', 'expected', 'actual', 'status')), t['id']
    for table in [t for t in report if t[0][:2] == ['Section', 'Weight, %']]:
        assert len(table) == len(rd['sections']) + 2 and compact(table[-1][3]) == compact('**' + rd['total_exact'] + '**').strip('*') or table[-1][3] == rd['total_exact']

    pdfs = {n: pages(out / (n + '.pdf')) for n in (REPORT, PRES, PRES + '_EN', PRINT, SHEET, SPEC)}
    draft_pdf, slides = pdfs[REPORT], pdfs[PRES]
    assert len(draft_pdf) == f['doc_counts']['pages'] and len(slides) == len(pres.slides)
    assert len(pdfs[PRINT]) == 2, 'printable passports: one page EN, one page RU'
    whole = ''.join(draft_pdf)
    for term in ('trail_private.maintenance()', 'T-31', 'It sent no real messages.', 'notification queue only', '15 minutes',
                 f['req']['brief'], f['tests']['brief'], rd['total_exact']):
        assert compact(term) in whole, term
    for n in (SHEET, PRINT):
        for term in ('R-16', rd['total']):
            assert compact(term) in ''.join(pdfs[n]), (n, term)
    assert len(pdfs[PRES + '_EN']) == len(slides)
    for deck, req_term in ((''.join(slides), f"SRS из {f['req']['total']} требований"), (''.join(pdfs[PRES + '_EN']), f"{f['req']['total']} measurable requirements")):
        for term in (req_term, 'R-16', rd['total'] + '%', f"{f['tests']['passed']}/{f['tests']['total']}", 'R-01', 'R-12', 'R-15'):
            assert compact(term) in deck, term
    for key, text in {**docs, **{k + '.pdf': ''.join(v) for k, v in pdfs.items()}}.items():
        assert not re.search(r'(?<!\d)(?:fifteenrequirements|15requirements|28(?:/|of)30(?:acceptance)?tests|30(?:acceptancetests|testcases)|R-01toR-15|R-01…R-15)', compact(text), re.I), key
    results = json.loads((root / 'docs/evidence/sql-checks.json').read_text(encoding='utf-8'))
    assert any((r['test_id'], r['requirement'], r['result']) == ('T-31', 'R-16', 'pass') for r in results['tests'])
    return [
        '', '## Acceptance and exported files', '',
        f"Evidence revision `{f['meta']['commit']}`, release {f['meta']['version']}.", '', f['req']['brief'], '', f['tests']['brief'], '',
        'The SRS table, status table, traceability matrix and requirement mapping of the report, the Russian specification, the worksheet, '
        'the Excel records and the backup slide agree by ID, status and test links.',
        'T-31 passed for R-16 at the notification queue; it sent no real messages.', '',
        f"Report PDF: {len(draft_pdf)} pages. Presentation PDF (RU and EN, department template): {len(slides)} slides each. Printable passports: 2 pages (EN, RU).", '',
        '## Weighted readiness under section 6 Г', '',
        '| Section | Weight, % | Completion, % | Contribution, points |', '|---|---:|---:|---:|',
        *[f"| {s['name']} | {s['weight']} | {s['ready']} | {s['contrib']} |" for s in rd['sections']],
        f"| **Total** | **100** | | **{rd['total_exact']}** |", '',
        f"Sum of weight × completion ÷ 100 = {rd['total_exact']} %, rounded to {rd['total']} %."]
