"""Final checks and the ZIP of the package."""
import hashlib, json, pathlib, shutil, zipfile
from verify_acceptance import pages as pdf_pages
from pptx import Presentation
TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'output'
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
prs = Presentation(OUT / 'Kanatbek_Nurdos_Prezentatsiya.pptx')
notes = sum(len(s.notes_slide.notes_text_frame.text.split()) for s in list(prs.slides)[:10])
t = (TH / 'templates' / 'Self_check.md').read_text(encoding='utf-8')
(OUT / 'Self_check.md').write_text(t.replace('{req_summary}', f['req']['brief']).replace('{test_summary}', f['tests']['brief']).replace('{readiness}', f['readiness']['total']).replace('{notes}', str(notes)).replace('{sources}', str(f['sources']['ok'])), encoding='utf-8')
(OUT / 'number_check.md').write_text((TH / 'build' / 'number_check.md').read_text(encoding='utf-8'), encoding='utf-8')
(OUT / 'facts.json').write_text(json.dumps({k: v for k, v in f.items() if k not in ('shots',)}, ensure_ascii=False, indent=1), encoding='utf-8')
# hard checks
assert len(pdf_pages(OUT / 'Kanatbek_Nurdos_Pasport.pdf')) == 1, 'passport must be one page'
assert len(prs.slides) >= 10
pages = {p.name: len(pdf_pages(p)) for p in sorted(OUT.glob('*.pdf'))}
z = OUT / 'AlaTau_predefense_package.zip'
for video in ('demo.mp4', 'crowdsourcing-live.mp4'):
    shutil.copyfile(TH.parent / video, OUT / 'demo' / video)
apk = OUT / 'demo' / 'AlaTau.apk'
assert hashlib.sha256(apk.read_bytes()).hexdigest() == f['demo']['apk_sha256'], 'Unexpected APK hash'
staged = TH / 'build' / z.name
files = [p for p in sorted(OUT.rglob('*')) if p.is_file() and p != z and not p.name.startswith(('~$', '.'))]
with zipfile.ZipFile(staged, 'w', zipfile.ZIP_DEFLATED) as zf:
    for p in files:
        zf.write(p, p.relative_to(OUT))
with zipfile.ZipFile(staged) as zf:
    assert zf.testzip() is None
    assert len(zf.namelist()) == len(files)
    for p in files:
        assert zf.read(p.relative_to(OUT).as_posix()) == p.read_bytes(), p
staged.replace(z)
print(len(files), 'files verified')
print('pages', pages, '| notes words', notes, '| zip', round(z.stat().st_size / 1e6, 1), 'MB')
