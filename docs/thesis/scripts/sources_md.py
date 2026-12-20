"""Write docs/thesis/sources_check.md from build/sources_check.json (order = order of citation in the draft)."""
import json, pathlib
TH = pathlib.Path(__file__).resolve().parents[1]
chk = {r['key']: r for r in json.loads((TH / 'build/sources_check.json').read_text(encoding='utf-8'))}
refs = {r['key']: r for r in json.loads((TH / 'references.json').read_text(encoding='utf-8'))}
order = json.loads((TH / 'build/thesis_numbers.json').read_text(encoding='utf-8'))['cite_order']
L = ['# Verification of sources', '',
     f'Every reference of the draft was checked on {next(iter(chk.values()))["checked"]} by `scripts/check_sources.py`: DOI metadata (title, year, first author) against the Crossref API and resolution of the DOI link; web pages by an HTTP GET request and a search for expected words on the page. Pages that block automated requests (Cloudflare, status 403) were opened and read manually in a browser; this is noted in the table. Numbering follows the list of references in the draft.', '',
     '| No. | Source | URL / DOI | HTTP | What was checked | Result |', '|---:|---|---|---:|---|---|']
for i, k in enumerate(order, 1):
    r, c = refs[k], chk[k]
    src = f"{r['author']}. {r['title']} ({r.get('year') or 'n.d.'})".replace('|', '/')
    if r['kind'] == 'doi':
        what = f"Crossref: title {'✓' if c.get('title_ok') else '✗'}, year {c.get('found_year')} {'✓' if c.get('year_ok') else '✗'}, author {'✓' if c.get('author_ok') else '✗'}; doi.org → {c.get('doi_resolves')}"
        url = c['url']
    else:
        what = ('page opened in a browser and content read (automated request blocked)' if c.get('note') else f"page title: {c.get('page_title', '')[:70]}; words found: {', '.join(c.get('found', []))}").replace('|', '/')
        url = c['url']
    L.append(f"| {i} | {src} | {url} | {c['status']} | {what} | {'confirmed' if c['ok'] else 'FAILED'} |")
L += ['', '## Corrections made to the earlier draft (AlaTau_Diploma_2027.docx)', '',
      '- Lim, Hamid Ali, *Smart Safety Hikers Application*: the DOI 10.30880/aitcs.2023.04.02.101 given in the draft is not registered (Crossref 404); the reference now points to the publisher page, which was opened and matches the title, journal, volume and pages.',
      '- Campbell et al. (Computers, Environment and Urban Systems): Crossref gives volume 97, not 98 as in the draft.',
      '- Rescue statistics: Kazinform (23.12.2025) reports 410 operations and 617 rescued people in 2025; another publication quoted 608. The draft uses the value of the cited article (617).',
      '- Ile-Alatau National Park: the cited page reports 945.9 thousand **visitors** in 2025 (the earlier draft said "visits or visitors").',
      '- Removed because they are no longer used in the text (the earlier draft described a planned usability study and a Telegram channel that are not part of this release): O\'Leary 2004; Creswell and Plano Clark 2018; Lewis 2018; Bangor et al. 2008; Brooke 1996; Braun and Clarke 2019; Xu et al. 2017; Trailforks and Hikingbook pages; OpenStreetMap tile policy; Telegram Mini Apps; Vercel and Supabase pricing.',
      '- Added and checked: analogues (FriendHike, Varsom RegObs, eQonaq, Almaty Hike), protocol standards (RFC 6455, 8030, 8292), platform documentation (Supabase, PostGIS, MapLibre, OpenFreeMap, AWS Terrain Tiles, Workbox, Lighthouse, Capacitor), first-aid sources, Efron and Tibshirani (bootstrap).',
      '', f"Result: {sum(1 for k in order if chk[k]['ok'])} of {len(order)} sources confirmed; no source had to be removed for not existing."]
(TH / 'sources_check.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
(TH / 'output' / 'sources_check.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
print('sources_check.md', len(order))
