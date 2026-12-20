"""Final checks and the ZIP of the package."""
import json, pathlib, zipfile, fitz
from pptx import Presentation
TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
prs = Presentation(OUT / 'Kanatbek_Nurdos_Prezentatsiya.pptx')
notes = sum(len(s.notes_slide.notes_text_frame.text.split()) for s in list(prs.slides)[:10])
t = (TH / 'templates' / 'Self_check.md').read_text(encoding='utf-8')
(OUT / 'Self_check.md').write_text(t.replace('{readiness}', f['readiness']['total']).replace('{notes}', str(notes)).replace('{sources}', str(f['sources']['ok'])), encoding='utf-8')
(OUT / 'number_check.md').write_text((TH / 'build' / 'number_check.md').read_text(encoding='utf-8'), encoding='utf-8')
(OUT / 'facts.json').write_text(json.dumps({k: v for k, v in f.items() if k not in ('shots',)}, ensure_ascii=False, indent=1), encoding='utf-8')
# hard checks
assert fitz.open(OUT / 'Kanatbek_Nurdos_Pasport.pdf').page_count == 1, 'passport must be one page'
assert len(prs.slides) >= 10
pages = {p.name: fitz.open(p).page_count for p in sorted(OUT.glob('*.pdf'))}
z = OUT / 'AlaTau_predefense_package.zip'
if z.exists():
    z.unlink()
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for p in sorted(OUT.rglob('*')):
        if p.is_file() and p != z:
            zf.write(p, p.relative_to(OUT))
print('pages', pages, '| notes words', notes, '| zip', round(z.stat().st_size / 1e6, 1), 'MB')
