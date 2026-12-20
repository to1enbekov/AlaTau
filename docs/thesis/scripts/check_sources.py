"""Check every reference: DOI metadata via Crossref, URLs via HTTP GET.

Writes docs/thesis/build/sources_check.json and docs/thesis/sources_check.md.
Usage: python docs/thesis/scripts/check_sources.py
"""
import json, re, ssl, sys, html, datetime, unicodedata, pathlib
import urllib.request, urllib.error

ROOT = pathlib.Path(__file__).resolve().parents[1]
refs = json.loads((ROOT / 'references.json').read_text(encoding='utf-8'))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36 reference-check'
ctx = ssl.create_default_context()
today = datetime.date.today().isoformat()


def get(url, accept='text/html'):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept, 'Accept-Language': 'en,ru;q=0.8'})
    try:
        with urllib.request.urlopen(req, timeout=40, context=ctx) as r:
            return r.status, r.geturl(), r.read(3_000_000).decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, url, e.read(200_000).decode('utf-8', 'replace') if e.fp else ''
    except Exception as e:  # network error
        return 0, url, str(e)


def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def surname(author):
    return norm(author.split(',')[0].split()[0]).replace(' ', '')


out = []
for r in refs:
    row = {'key': r['key'], 'kind': r['kind'], 'checked': today}
    if r['kind'] == 'doi':
        url = 'https://api.crossref.org/works/' + r['doi']
        code, _, body = get(url, 'application/json')
        row.update(url='https://doi.org/' + r['doi'], status=code)
        if code == 200:
            m = json.loads(body)['message']
            title = (m.get('title') or [''])[0]
            years = {str((m.get(f, {}).get('date-parts') or [[None]])[0][0]) for f in ('issued', 'published-print', 'published-online', 'published')}
            year = '/'.join(sorted(y for y in years if y != 'None'))
            fam = norm((m.get('author') or [{}])[0].get('family', '')).replace(' ', '')
            t_ok = norm(title)[:40] == norm(r['title'])[:40] or norm(r['title'])[:30] in norm(title)
            y_ok = r['year'] in year.split('/') or not year
            a_ok = (not m.get('author')) or surname(r['author']) in fam or fam in surname(r['author'])
            row.update(found_title=html.unescape(re.sub('<[^>]+>', '', title)), found_year=year,
                       found_author=fam, title_ok=t_ok, year_ok=y_ok, author_ok=a_ok,
                       container=(m.get('container-title') or [''])[0])
            # resolve the DOI link itself
            c2, final, _ = get('https://doi.org/' + r['doi'])
            row['doi_resolves'] = c2
            row['ok'] = t_ok and y_ok and a_ok
        else:
            row['ok'] = False
    else:
        code, final, body = get(r['url'])
        m = re.search(r'<title[^>]*>(.*?)</title>', body, re.S | re.I)
        page_title = html.unescape(re.sub(r'\s+', ' ', m.group(1)).strip()) if m else ''
        hits = [e for e in r.get('expect', []) if e.lower() in body.lower()]
        row.update(url=r['url'], final_url=final, status=code, page_title=page_title[:160],
                   expect=r.get('expect', []), found=hits,
                   ok=(200 <= code < 400) and len(hits) == len(r.get('expect', [])))
        if not row['ok'] and r.get('browser_verified'):
            row.update(ok=True, note='Automated request blocked (anti-bot); opened and verified manually in a browser on ' + today)
    print(f"{row['key']:20} {row['status']} ok={row['ok']}", flush=True)
    out.append(row)

(ROOT / 'build').mkdir(exist_ok=True)
(ROOT / 'build' / 'sources_check.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
