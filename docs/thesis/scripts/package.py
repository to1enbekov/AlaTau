"""Final checks, copies with the names required by the guidelines, and the ZIP of the package."""
import json, pathlib, zipfile, shutil, fitz
from pptx import Presentation
TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
prs = Presentation(OUT / 'AlaTau_presentation_predefence.pptx')
notes = sum(len(s.notes_slide.notes_text_frame.text.split()) for s in list(prs.slides)[:12])
# copies named as required by section 7 of the guidelines (Фамилия_Имя_Черновик / Презентация / Паспорт)
for src, dst in [('AlaTau_Diploma_Project_Report_Predefense.docx', 'Kanatbek_Nurdos_Chernovik.docx'),
                 ('AlaTau_Diploma_Project_Report_Predefense.pdf', 'Kanatbek_Nurdos_Chernovik.pdf'),
                 ('AlaTau_presentation_predefence.pptx', 'Kanatbek_Nurdos_Prezentatsiya.pptx'),
                 ('AlaTau_presentation_predefence.pdf', 'Kanatbek_Nurdos_Prezentatsiya.pdf'),
                 ('Рабочий_лист_распечатать.pdf', 'Kanatbek_Nurdos_Pasport.pdf')]:
    shutil.copyfile(OUT / src, OUT / dst)
for old in ['Kanatbek_Nurdos_Pasport.docx', 'Kanatbek_Nurdos_Rabochiy_list.docx', 'Kanatbek_Nurdos_Rabochiy_list.pdf']:
    (OUT / old).unlink(missing_ok=True)
t = (TH / 'templates' / 'Self_check.md').read_text(encoding='utf-8')
(OUT / 'Self_check.md').write_text(t.replace('{readiness}', f['readiness']['total']).replace('{notes}', str(notes)).replace('{sources}', str(f['sources']['ok'])), encoding='utf-8')
(OUT / 'number_check.md').write_text((TH / 'build' / 'number_check.md').read_text(encoding='utf-8'), encoding='utf-8')
(OUT / 'facts.json').write_text(json.dumps({k: v for k, v in f.items() if k not in ('shots',)}, ensure_ascii=False, indent=1), encoding='utf-8')
# hard checks
pp = fitz.open(OUT / 'Рабочий_лист_распечатать.pdf')
assert pp.page_count == 2, 'printable passports must be exactly two pages (EN, RU)'
assert len(prs.slides) >= 10
pages = {p.name: fitz.open(p).page_count for p in sorted(OUT.glob('*.pdf'))}
z = OUT / 'AlaTau_predefense_package.zip'
z.unlink(missing_ok=True)
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for p in sorted(OUT.rglob('*')):
        if p.is_file() and p != z:
            zf.write(p, p.relative_to(OUT))
print('pages', pages, '| notes words', notes, '| zip', round(z.stat().st_size / 1e6, 1), 'MB')
