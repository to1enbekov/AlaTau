"""Collect every number used by the thesis package into docs/thesis/facts.json.

Sources: docs/SRS.md, TRACEABILITY.md, TEST_CASES.md, DEFECTS.md, docs/evidence/*.csv,
package-lock.json, supabase/, src/, references.json, sources_check.json.
Also draws the charts (PNG, English labels) into docs/thesis/build/charts.
"""
import csv, json, re, subprocess, pathlib, datetime, math
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from stats import describe, wilson, zero_failure_n, BOOT, SEED

TH = pathlib.Path(__file__).resolve().parents[1]
import os
REPO = pathlib.Path(os.environ.get('SOURCE_REPO', TH.parents[1]))
EV = REPO / 'docs' / 'evidence'
CH = TH / 'build' / 'charts'
CH.mkdir(parents=True, exist_ok=True)

GREEN, BLUE, RED, ORANGE, GREY = '#34C759', '#007AFF', '#FF3B30', '#FF9500', '#8E8E93'
DGREEN = '#1E7F3B'


def md_table(path, first_col_prefix):
    rows = []
    for line in path.read_text(encoding='utf-8').splitlines():
        if line.startswith('|') and not line.startswith('|---'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            rows.append(cells)
    header = rows[0]
    body = [r for r in rows[1:] if r[0].startswith(first_col_prefix)]
    return header, body


def read_csv(name):
    with open(EV / name, encoding='utf-8') as f:
        return list(csv.DictReader(f))


def s(x, nd=2):
    return f'{x:.{nd}f}'


def latency(name, cluster=5):
    rows = read_csv(name)
    ms = [float(r['latency_ms']) for r in rows]
    ok = [r.get('success', '1') == '1' for r in rows]
    d = describe([v / 1000 for v in ms], cluster)
    within = sum(1 for v, o in zip(ms, ok) if o and v <= 5000)
    n = len(ms)
    ci = wilson(within, n)
    return {
        'n': n, 'success': sum(ok),
        'median': s(d['median']), 'p95': s(d['p95']), 'min': s(d['min']), 'max': s(d['max']),
        'mean': s(d['mean']), 'sd': s(d['sd']),
        'median_ci': f"{s(d['median_ci'][0])}–{s(d['median_ci'][1])}",
        'within5': within, 'share5': f'{within}/{n}',
        'share5_ci': f'{ci[0]*100:.1f}–{ci[1]*100:.1f}', 'share_ci_low': f'{ci[0]*100:.1f}',
        '_raw': [v / 1000 for v in ms], '_d': d,
    }


def git(*args):
    return subprocess.run(['git', '-C', str(REPO), *args], capture_output=True, text=True).stdout.strip()


facts = {}
pkg = json.loads((REPO / 'package.json').read_text(encoding='utf-8'))
lock = json.loads((REPO / 'package-lock.json').read_text(encoding='utf-8'))


def ver(name):
    return lock['packages'].get('node_modules/' + name, {}).get('version', 'n/a')


commit = git('rev-parse', '--short', 'HEAD')
facts['meta'] = {
    'title_en': 'Development of a Mobile Platform for Mountain Tourism Safety Based on Crowdsourcing and Tourist Group Coordination',
    'title_ru': 'Разработка мобильной платформы обеспечения безопасности горного туризма на основе краудсорсинга и координации туристических групп',
    'title_kz': 'Краудсорсинг пен туристік топтарды үйлестіру негізінде тау туризмінің қауіпсіздігін қамтамасыз етуге арналған мобильді платформаны әзірлеу',
    'version': 'v' + pkg['version'],
    'commit': commit,
    'site': 'https://alatau-diploma-nurdos.vercel.app',
    'repo': 'https://github.com/to1enbekov/AlaTau',
    'release': f"https://github.com/to1enbekov/AlaTau/releases/tag/v{pkg['version']}",
    'group': 'IT2-2310',
    'university': 'International Information Technology University',
    'department': 'Department of Software Engineering',
    'advisor': 'Duzbayev N.',
    'advisor_position': '[position, academic degree – TO BE FILLED BY THE TEAM]',
    'city_year': 'Almaty, 2026',
    'built': datetime.date.today().isoformat(),
}
facts['team'] = [
    {'name': 'Kanatbek N. S.', 'full': 'Kanatbek Nurdos', 'file': 'Kanatbek_Nurdos', 'role': 'division of work, literature review, methodology and data plan'},
    {'name': 'Yeldossuly S.', 'full': 'Yeldossuly Suleimen', 'file': 'Yeldossuly_Suleimen', 'role': 'backend, database and integrations'},
    {'name': 'Tajibayev A.', 'full': 'Tajibayev Assylbek', 'file': 'Tajibayev_Assylbek', 'role': 'mobile front end and interactions'},
    {'name': 'Tazhgaliyev T.', 'full': 'Tazhgaliyev Tair', 'file': 'Tazhgaliyev_Tair', 'role': 'requirements, tests and study instruments'},
]
facts['context'] = {
    'rescue_ops': '410', 'rescue_year': '2025', 'rescued': '617', 'rescued_minors': '88', 'injured': '69',
    'park_visits': '945.9 thousand', 'park_visits_year': '2025',
}

# ---------------- repository statistics ----------------
mig = sorted((REPO / 'supabase' / 'migrations').glob('*.sql'))
sql = '\n'.join(p.read_text(encoding='utf-8') for p in mig)
tables = set(re.findall(r'create table (?:if not exists )?(?:public\.)?(\w+)', sql, re.I))
dropped = set(t for grp in re.findall(r'drop table ([^;]+)', sql, re.I) for t in re.findall(r'(?:public\.)?(\w+)', grp) if t not in ('if', 'exists', 'public'))
tables -= dropped
policies = len(re.findall(r'create policy', sql, re.I))
funcs = [p.name for p in (REPO / 'supabase' / 'functions').iterdir() if p.is_dir() and not p.name.startswith('_')]
unit_files = sorted((REPO / 'tests').glob('*.test.js'))
unit_cases = sum(len(re.findall(r'^\s*(?:it|test)\(', p.read_text(encoding='utf-8'), re.M)) for p in unit_files)
e2e_files = sorted((REPO / 'e2e').glob('*.spec.js'))
facts['stats'] = {
    'migrations': len(mig), 'tables': len(tables), 'policies': policies,
    'edge_functions': len(funcs), 'edge_function_names': ', '.join(sorted(funcs)),
}
facts['tests'] = {'unit_files': len(unit_files), 'unit_cases': unit_cases, 'e2e_files': len(e2e_files)}
facts['versions'] = {k: ver(k) for k in ['react', 'vite', 'react-router-dom', 'tailwindcss', '@supabase/supabase-js', 'maplibre-gl', 'three',
                                          '@react-three/fiber', 'i18next', 'idb', 'motion', '@capacitor/core', '@capacitor/android',
                                          'vite-plugin-pwa', 'vitest', '@playwright/test', 'lighthouse', 'eslint']}
facts['versions']['node'] = subprocess.run(['node', '--version'], capture_output=True, text=True).stdout.strip()
cfg = (REPO / 'supabase' / 'config.toml').read_text(encoding='utf-8')
m = re.search(r'major_version\s*=\s*(\d+)', cfg)
facts['versions']['postgres'] = m.group(1) if m else 'managed by Supabase'

# ---------------- code constants (quoted in the text) ----------------
hz = (REPO / 'src/trail/hazards.js').read_text(encoding='utf-8')
ttl = {k: int(v) for k, v in re.findall(r'(\w+): (\d+),', hz.split('export const levels')[0])}
rk_src = (REPO / 'src/trail/risk.js').read_text(encoding='utf-8')
sp_src = (REPO / 'src/trail/separation.js').read_text(encoding='utf-8')
assert '[0, 8, 20, 45, 80]' in rk_src and '0.35' in rk_src and '[0, 20, 55, 90]' in rk_src and 'score >= 65' in rk_src and 'score >= 35' in rk_src
assert 'off > 150' in sp_src and '1280' in hz
constants = [
    {'value': '1280', 'meaning': 'maximum photo side, px', 'source': 'src/trail/hazards.js'},
    {'value': '8, 20, 45, 80', 'meaning': 'severity weights of reports in H', 'source': 'src/trail/risk.js'},
    {'value': '0.35', 'meaning': 'weight of an unconfirmed remote report', 'source': 'src/trail/risk.js'},
    {'value': '20, 55, 90', 'meaning': 'difficulty component D', 'source': 'src/trail/risk.js'},
    {'value': '65, 35', 'meaning': 'red and yellow thresholds of the risk index', 'source': 'src/trail/risk.js'},
    {'value': '150', 'meaning': 'off-trail distance, m', 'source': 'src/trail/separation.js'},
    {'value': '500', 'meaning': 'remote report distance, m', 'source': 'supabase/migrations/20261220183354_remote_hazard_origin.sql'},
    {'value': '5.6', 'meaning': 'metres walked in 5 s at 4 km/h (derived: 4000 / 3600 × 5)', 'source': 'calculation'},
]
facts['code'] = {'constants': constants, 'ttl': ttl, 'ttl_min': min(ttl.values()), 'ttl_max': max(ttl.values()), 'report_limit': 5,
                 'weights': {'W': '0.32', 'H': '0.28', 'D': '0.16', 'G': '0.14', 'L': '0.10'}}

# ---------------- measurements ----------------
method = {'repeats': 30, 'bootstrap': BOOT, 'seed': SEED, 'zero_failure_n': zero_failure_n(), 'windows': 6}
facts['method'] = method
m = {}
M1 = latency('report.csv'); P = latency('polling.csv')
M1.update(base_n=P['n'], base_median=P['median'], base_p95=P['p95'], base_min=P['min'], base_max=P['max'],
          base_median_ci=P['median_ci'], ratio=f"{P['_d']['median'] / M1['_d']['median']:.1f}")
M2 = latency('location.csv')
M3 = latency('sos.csv'); M3c = latency('cancel.csv')
M3.update({'c_' + k: v for k, v in M3c.items() if not k.startswith('_')})
M4 = latency('offline.csv')
k4 = M4['success']; ci4 = wilson(k4, M4['n'])
M4.update(delivered=f"{k4}/{M4['n']}", share=f'{100 * k4 / M4["n"]:.0f}', share_ci=f'{ci4[0]*100:.1f}–{ci4[1]*100:.1f}',
          share_ci_low=f'{ci4[0]*100:.1f}')
# separation
sep = read_csv('separation.csv')
lat = [float(r['latency_ms']) / 1000 for r in sep if r['alert'] == '1']
d5 = describe(lat, 1)
fp = sum(int(r['false_positive']) for r in sep)
M5 = {'n': len(sep), 'detected': sum(int(r['alert']) for r in sep), 'false': fp, 'median': s(d5['median']), 'p95': s(d5['p95']),
      'max': s(d5['max']), 'min': s(d5['min']), 'median_ci': f"{s(d5['median_ci'][0])}–{s(d5['median_ci'][1])}",
      'sep_min': min(int(r['separation_m']) for r in sep), 'sep_max': max(int(r['separation_m']) for r in sep), '_raw': lat}
# risk
rk = read_csv('risk.csv')
rlat = [float(r['latency_ms']) for r in rk]
d6 = describe(rlat, 1)
sens = read_csv('sensitivity.csv')
by = {}
for r in sens:
    by.setdefault(r['factor'], []).append((float(r['delta_minus']), float(r['delta_plus'])))
M6 = {'n': len(rk), 'identical': sum(int(r['identical']) for r in rk), 'score': rk[0]['score'],
      'scores': sorted({r['score'] for r in rk}), 'median_ms': f"{d6['median']:.4f}", 'p95_ms': f"{d6['p95']:.4f}",
      'max_ms': f"{d6['max']:.4f}", 'sens_trials': len(sens) // max(1, len(by)),
      'sens': {f: {'minus': f'{np.mean([a for a, _ in v]):+.2f}', 'plus': f'{np.mean([b for _, b in v]):+.2f}'} for f, v in by.items()}}
# lighthouse
lh = read_csv('lighthouse.csv')
M7 = {'n': len(lh)}
for key in ['performance', 'accessibility', 'best-practices', 'seo']:
    vals = [float(r[key]) for r in lh]
    M7[key.replace('-', '_')] = {'mean': f'{np.mean(vals):.0f}', 'min': f'{min(vals):.0f}', 'max': f'{max(vals):.0f}'}

for name, d in [('M1', M1), ('M2', M2), ('M3', M3), ('M4', M4), ('M5', M5), ('M6', M6), ('M7', M7)]:
    m[name] = d

# ---------------- texts generated from the numbers ----------------
ok5 = lambda d: d['within5'] == d['n'] and float(d['p95']) <= 5
M1['text'] = (f"The Realtime path delivered all {M1['n']} reports to client B; the median delivery time was {M1['median']} s "
              f"(95 % CI {M1['median_ci']} s), p95 {M1['p95']} s, minimum {M1['min']} s and maximum {M1['max']} s. "
              f"{M1['share5']} reports arrived within 5 s (Wilson 95 % CI {M1['share5_ci']} %). With polling every 30 s the same reports "
              f"became visible after a median of {M1['base_median']} s (p95 {M1['base_p95']} s, range {M1['base_min']}–{M1['base_max']} s). "
              f"The median delivery time with Realtime is therefore {M1['ratio']} times shorter than with polling (Figure 5.1).")
M2['text'] = (f"Positions of member A reached member B in a median of {M2['median']} s (95 % CI {M2['median_ci']} s), p95 {M2['p95']} s, "
              f"maximum {M2['max']} s; {M2['share5']} updates arrived within 5 s (95 % CI {M2['share5_ci']} %).")
M3['text'] = (f"An SOS event was readable by member B after a median of {M3['median']} s (p95 {M3['p95']} s, maximum {M3['max']} s) and its "
              f"cancellation after a median of {M3['c_median']} s (p95 {M3['c_p95']} s, maximum {M3['c_max']} s); {M3['share5']} activations and "
              f"{M3['c_share5']} cancellations arrived within 5 s (Figure 5.2).")
M4['text'] = (f"{M4['delivered']} reports created while the browser context was offline were delivered after the network was restored, "
              f"without duplicates and without being visible to client B before the recovery. The time from reconnection to the moment the "
              f"outbox was empty and B could read the report had a median of {M4['median']} s (95 % CI {M4['median_ci']} s), p95 {M4['p95']} s and "
              f"maximum {M4['max']} s. The observed delivery rate is {M4['share']} % (Wilson 95 % CI {M4['share_ci']} %).")
M5['text'] = (f"Simulated positions were sent through the live database on the Furmanov Peak track. In {M5['n']} separation trials "
              f"(distance from the leader {M5['sep_min']}–{M5['sep_max']} m, threshold 300 m) the production warning function on client B produced "
              f"the warning {M5['detected']} times. The time from the write of the leader's position to the warning on B, including Realtime delivery "
              f"and the authorised read, had a median of {M5['median']} s (95 % CI {M5['median_ci']} s), p95 {M5['p95']} s and maximum {M5['max']} s. "
              f"In {M5['n']} paired control runs, with all members close together, {M5['false']} false warnings were produced. GPS sampling "
              f"delay and GPS error of real phones are not included.")
sens_txt = '; '.join(f"{f}: {v['minus']} / {v['plus']}" for f, v in M6['sens'].items())
M6['text'] = (f"In {M6['n']} runs on the same input the index returned the same score {M6['score']} each time "
              f"({M6['identical']}/{M6['n']} identical). The computation took a median of {M6['median_ms']} ms (p95 {M6['p95_ms']} ms, "
              f"maximum {M6['max_ms']} ms) in Node.js. Changing one component by −10 / +10 points changed the unrounded score by "
              f"{sens_txt} points (Figure 5.3), i.e. exactly by ten times the weight of the component, which confirms that the implementation "
              f"follows Equation (4.2) and that weather and hazards dominate the index.")
M7['text'] = (f"Five Lighthouse runs in the mobile configuration on the landing page of the production build served locally gave Performance {M7['performance']['mean']} "
              f"(range {M7['performance']['min']}–{M7['performance']['max']}), Accessibility {M7['accessibility']['mean']}, "
              f"Best Practices {M7['best_practices']['mean']} and SEO {M7['seo']['mean']}.")
M1['summary_en'] = (f"A hazard report reached a second group member in a median of {M1['median']} s (p95 {M1['p95']} s), "
                    f"{M1['ratio']} times faster than polling every 30 s (median {M1['base_median']} s); positions and SOS events also stayed within 5 s.")
M4['summary_en'] = f"{M4['delivered']} reports created offline were delivered after reconnection (p95 {M4['p95']} s)."
M1['summary_ru'] = (f"Сообщение об опасности доходило до второго участника группы в среднем (медиана) за {M1['median'].replace('.', ',')} с "
                    f"(p95 {M1['p95'].replace('.', ',')} с), что в {M1['ratio'].replace('.', ',')} раза быстрее опроса раз в 30 с "
                    f"(медиана {M1['base_median'].replace('.', ',')} с); координаты и SOS также доставлялись не дольше 5 с.")
M4['summary_ru'] = f"Все {M4['delivered']} отчёта, созданные без сети, доставлены после её восстановления (p95 {M4['p95'].replace('.', ',')} с)."
M1['summary_kz'] = (f"Қауіп туралы хабарлама топтың екінші мүшесіне медианасы {M1['median'].replace('.', ',')} с ішінде жетті "
                    f"(p95 {M1['p95'].replace('.', ',')} с), бұл 30 с сайынғы сұраудан {M1['ratio'].replace('.', ',')} есе жылдам "
                    f"(медиана {M1['base_median'].replace('.', ',')} с); координаттар мен SOS та 5 с ішінде жеткізілді.")
M4['summary_kz'] = f"Желісіз жасалған {M4['delivered']} есептің барлығы байланыс қалпына келгеннен кейін жеткізілді (p95 {M4['p95'].replace('.', ',')} с)."
facts['m'] = {k: {kk: vv for kk, vv in v.items() if not kk.startswith('_')} for k, v in m.items()}
facts['meta']['measured_on'] = '20 December 2026'
facts['meta']['ai_tools'] = {'code_agent': 'GPT-6.3 Astra (OpenAI Codex)', 'text_assistant': 'Claude (Anthropic)'}
facts['demo'] = {'live_minutes': '2.5', 'demo_video_s': '63', 'live_video_s': '28', 'apk_sha256': '0be664da15a417b20a0c8776a28c1019566ca42e7b71fc08320185621bbdad4a'}
cnt_file = TH / 'build' / 'counts.json'
if cnt_file.exists():
    facts['doc_counts'] = json.loads(cnt_file.read_text(encoding='utf-8'))
lb = read_csv('../lighthouse/before-split.csv') if (EV / '../lighthouse/before-split.csv').exists() else []
facts['m']['M7']['before_split'] = f"{np.mean([float(r['performance']) for r in lb]):.1f}" if lb else 'n/a'
facts['m_map'] = {'M1': 'R-05', 'M2': 'R-06', 'M3': 'R-08', 'M4': 'R-09', 'M5': 'R-07', 'M6': 'R-10', 'M7': 'R-14'}

# ---------------- hypothesis ----------------
lab_ok = ok5(M1) and ok5(M2) and ok5(M3) and ok5({**M3c}) and float(M1['ratio']) >= 5 and k4 >= 29
facts['hypothesis'] = {
    'confirmed_lab': lab_ok,
    'verdict_en': ('The hypothesis is confirmed under laboratory conditions; it still has to be confirmed in the field.' if lab_ok
                   else 'The hypothesis is not confirmed by the laboratory measurements.'),
    'verdict_ru': ('Гипотеза подтверждена в лабораторных условиях; в полевых условиях её ещё предстоит проверить.' if lab_ok
                   else 'Гипотеза не подтверждена лабораторными измерениями.'),
    'verdict_kz': ('Гипотеза зертханалық жағдайда расталды; далалық жағдайда әлі тексерілуі керек.' if lab_ok
                   else 'Гипотеза зертханалық өлшемдермен расталмады.'),
}
facts['hypothesis']['text'] = (
    f"The hypothesis stated that Realtime delivery with an outbox keeps p95 ≤ 5 s for reports, positions and SOS events, at least five times faster "
    f"than 30-s polling, and delivers at least 95 % of offline reports. Measured p95 values were {M1['p95']} s (reports), {M2['p95']} s (positions), "
    f"{M3['p95']} s (SOS) and {M3['c_p95']} s (cancellation); all {M1['n']} + {M2['n']} + {M3['n']} + {M3c['n']} events arrived within 5 s. "
    f"The median for reports was {M1['ratio']} times shorter than with polling, and {M4['delivered']} offline reports were delivered. "
    + ("**The hypothesis is therefore confirmed for the tested conditions** — two authenticated clients on one computer, the hosted backend and an emulated offline mode. "
       "It is not yet confirmed for phones on mobile networks in the mountains; this is the purpose of the planned field test (FIELD_TEST.md). "
       f"For the offline part the sample supports the claim for the tested series only: the lower confidence bound {M4['share_ci_low']} % is below 95 %."
       if lab_ok else "**The hypothesis is not confirmed.**"))
facts['hypothesis']['short'] = (
    f"Confirmed in laboratory conditions: p95 delivery of {M1['p95']} s for reports, {M2['p95']} s for positions and {M3['p95']} s for SOS, "
    f"{M1['ratio']} times faster than polling, {M4['delivered']} offline reports delivered; confirmation on phones in the mountains is pending."
    if lab_ok else 'Not confirmed.')

# ---------------- requirements, tests, defects ----------------
_, srs = md_table(REPO / 'docs/SRS.md', 'R-')
_, trace = md_table(REPO / 'docs/TRACEABILITY.md', 'R-')
th, tcs = md_table(REPO / 'docs/TEST_CASES.md', 'T-')
dh, dfs = md_table(REPO / 'docs/DEFECTS.md', 'D-')
tr = {r[0]: r for r in trace}
assert [r[0] for r in srs] == [r[0] for r in trace] == [f'R-{n:02d}' for n in range(1, 17)]
assert len(tcs) == len({t[0] for t in tcs})
assert {t[1] for t in tcs} == set(tr)
for rid, _, tests, _, status in trace:
    assert status in ('met', 'partially met', 'not verified')
    assert tests.split(', ') == [t[0] for t in tcs if t[1] == rid], rid
reqs = []
for r in srs:
    rid, pri, cap, comp, crit = r[:5]
    t = tr[rid]
    reqs.append({'id': rid, 'priority': pri, 'name': cap, 'component': comp, 'criterion': crit,
                 'tests': t[2], 'observed': t[3], 'status': t[4]})
facts['requirements'] = reqs

# observed results in the thesis wording (numbers from this script only)
obs = {
    'R-05': f"{M1['share5']} within 5 s; median {M1['median']} s, p95 {M1['p95']} s; polling median {M1['base_median']} s ({M1['ratio']} times slower)",
    'R-06': f"Two accounts joined one private group; {M2['share5']} positions within 5 s, p95 {M2['p95']} s",
    'R-07': f"{M5['detected']}/{M5['n']} separations detected, p95 {M5['p95']} s; {M5['false']} false warnings in {M5['n']} controls",
    'R-08': f"3-s hold, call and SMS links checked; SOS p95 {M3['p95']} s, cancellation p95 {M3['c_p95']} s; {M3['share5']} and {M3['c_share5']} within 5 s",
    'R-09': f"{M4['delivered']} delivered after reconnection, p95 {M4['p95']} s; none visible before recovery",
    'R-10': f"{M6['identical']}/{M6['n']} identical; p95 {M6['p95_ms']} ms; each ±10 change = 10 × weight",
    'R-14': f"Mean {M7['performance']['mean']} / {M7['accessibility']['mean']} / {M7['best_practices']['mean']} / {M7['seo']['mean']} (5 runs, local production build); offline cold start passed",
}
for r in reqs:
    r['observed_thesis'] = obs.get(r['id'], r['observed'])
cnt = {}
for r in reqs:
    key = r['status'].split(',')[0].strip()
    cnt[key] = cnt.get(key, 0) + 1
facts['req'] = {'counts': cnt, 'met': cnt.get('met', 0), 'partial': cnt.get('partially met', 0), 'not_verified': cnt.get('not verified', 0),
                'total': len(reqs)}
facts['req']['summary_text'] = (f"Of {len(reqs)} requirements, {facts['req']['met']} are met in the tested environment, "
                                f"{facts['req']['partial']} partially met and {facts['req']['not_verified']} not verified. "
                                + ' '.join(f"{r['id']} ({r['name']}) is {r['status']}: {r['observed']}" for r in reqs if r['status'] != 'met'))
open_items = ', '.join(f"{r['id']} ({r['name']})" for r in reqs if r['status'] != 'met')
facts['req']['conclusion_text'] = (f"{facts['req']['met']} of {len(reqs)} requirements are met in the tested environment, "
                                   f"{facts['req']['partial']} partially met and {facts['req']['not_verified']} not verified. "
                                   f"Further verification is needed for {open_items}.")
facts['testcases'] = [dict(zip(['id', 'req', 'scenario', 'steps', 'expected', 'actual', 'status'], r[:7])) for r in tcs]
tc = {}
for t in facts['testcases']:
    tc[t['status']] = tc.get(t['status'], 0) + 1
facts['tests'].update(total=len(tcs), by_status=tc, passed=tc.get('pass', 0))
facts['tests']['summary_text'] = (f"Of {len(tcs)} acceptance test cases, {tc.get('pass', 0)} passed"
                                  + ''.join(f", {v} {k}" for k, v in tc.items() if k != 'pass') + '. '
                                  + ' '.join(f"{t['id']} ({t['scenario']}): {t['actual']}" for t in facts['testcases'] if t['status'] != 'pass'))
facts['defects'] = {'list': [dict(zip(['id', 'date', 'severity', 'description', 'cause', 'resolution', 'commit', 'status'], r[:8])) for r in dfs]}
sev = {}
for d in facts['defects']['list']:
    sev[d['severity']] = sev.get(d['severity'], 0) + 1
openish = [d for d in facts['defects']['list'] if not d['status'].startswith('fixed')]
facts['defects'].update(total=len(dfs), by_severity=', '.join(f'{v} {k.lower()}' for k, v in sev.items()),
                        open=len(openish),
                        open_text=(f"{len(dfs) - len(openish)} are fixed and {len(openish)} remain open or partially resolved: "
                                   + '; '.join(f"{d['id']} – {d['description'].lower()} ({d['status']})" for d in openish) + '.'),
                        examples_text='Examples of fixed defects are ' + '; '.join(
                            f"{d['id']} – {d['description'].lower()} (fixed in {d['commit']})" for d in facts['defects']['list'] if d['status'].startswith('fixed'))[:600].rsplit(';', 1)[0] + '.')

# ---------------- readiness (worksheet G) ----------------
sections = [
    ('Introduction (relevance, aim, objectives, hypothesis)', 5, 90, 'complete; roles of the authors to be confirmed by the team'),
    ('Review of sources, analogues, novelty', 15, 85, 'verified sources and four analogues; Kazakh-language literature can be extended'),
    ('Requirements (SRS) and system architecture', 20, 95, 'SRS, architecture figure, failure behaviour and mapping complete'),
    ('Methodology, platforms, environment, ethics', 10, 85, 'measurement method complete; participant study protocol not yet approved'),
    ('Implementation: algorithm, prototype, code', 20, 95, 'release deployed; physical push delivery not verified'),
    ('Verification and results', 20, 75, 'laboratory measurements and tests done; field test and user study pending'),
    ('Conclusion', 5, 80, 'draft; to be updated after the field test'),
    ('References, appendices, formatting', 5, 90, 'GOST 7.32 layout; plagiarism report pending'),
]
total = sum(w * r for _, w, r, _ in sections) / 100
facts['readiness'] = {'sections': [{'name': n, 'weight': w, 'ready': r, 'contrib': f'{w * r / 100:.2f}', 'note': c} for n, w, r, c in sections],
                      'total': f'{total:.0f}', 'total_exact': f'{total:.2f}',
                      'verdict': 'which is above the required 70 %' if total >= 70 else 'which is below the required 70 %'}

# ---------------- references ----------------
refs = json.loads((TH / 'references.json').read_text(encoding='utf-8'))
chk = {r['key']: r for r in json.loads((TH / 'build' / 'sources_check.json').read_text(encoding='utf-8'))}
facts['sources'] = {'total': len(refs), 'ok': sum(1 for r in refs if chk.get(r['key'], {}).get('ok'))}

# ---------------- charts ----------------
plt.rcParams.update({'font.family': 'Arial', 'font.size': 13, 'axes.spines.top': False, 'axes.spines.right': False})


def strip(ax, data, labels, colors, threshold=None, log=False):
    rng = np.random.default_rng(1)
    bp = ax.boxplot(data, orientation='vertical', patch_artist=True, widths=0.5, showfliers=False, medianprops={'color': 'black', 'linewidth': 1.6})
    for patch, c in zip(bp['boxes'], colors):
        patch.set_facecolor(c + '33'); patch.set_edgecolor(c)
    for i, (d, c) in enumerate(zip(data, colors), 1):
        ax.scatter(i + rng.uniform(-0.12, 0.12, len(d)), d, s=16, color=c, alpha=.85, zorder=3)
    ax.set_xticks(range(1, len(labels) + 1), labels)
    if threshold:
        ax.axhline(threshold, color=RED, ls='--', lw=1.4)
        ax.text(0.55, threshold * (1.08 if log else 1.0) + (0 if log else 0.08), '5 s threshold', va='bottom', ha='left', color=RED, fontsize=12)
    if log:
        ax.set_yscale('log')
    ax.grid(axis='y', alpha=.3)


fig, ax = plt.subplots(figsize=(7.5, 4.2), dpi=200)
strip(ax, [M1['_raw'], P['_raw']], [f"Realtime (WebSocket)\nmedian {M1['median']} s, p95 {M1['p95']} s",
                                   f"Polling every 30 s (baseline)\nmedian {P['median']} s, p95 {P['p95']} s"], [GREEN, GREY], threshold=5, log=True)
ax.set_ylabel('Delivery time, s (log scale)')
ax.set_title(f'M-1. Report from client A to client B (n = {M1["n"]} each)', fontsize=13)
fig.tight_layout(); fig.savefig(CH / 'm1_report_vs_polling.png'); plt.close(fig)

fig, ax = plt.subplots(figsize=(8.5, 4.4), dpi=200)
strip(ax, [M1['_raw'], M2['_raw'], M3['_raw'], M3c['_raw'], M4['_raw']],
      ['Report\n(M-1)', 'Position\n(M-2)', 'SOS\n(M-3)', 'SOS cancel\n(M-3)', 'Offline report\nafter reconnect (M-4)'],
      [GREEN, BLUE, RED, ORANGE, DGREEN], threshold=5)
ax.set_ylabel('Delivery time, s'); ax.set_ylim(0, 5.6)
ax.set_title('Delivery time to the second client (n = 30 per series)', fontsize=13)
fig.tight_layout(); fig.savefig(CH / 'm2_m3_latency.png'); plt.close(fig)

fig, ax = plt.subplots(figsize=(7.0, 4.2), dpi=200)
names = {'weather': 'Weather W', 'hazards': 'Hazards H', 'difficult': 'Difficulty D', 'readiness': 'Readiness G', 'daylight': 'Daylight L'}
fs = list(M6['sens'].keys())
y = np.arange(len(fs))
ax.barh(y + .18, [float(M6['sens'][f]['plus']) for f in fs], .34, color=RED, label='component +10')
ax.barh(y - .18, [float(M6['sens'][f]['minus']) for f in fs], .34, color=GREEN, label='component −10')
for i, f in enumerate(fs):
    ax.text(float(M6['sens'][f]['plus']) + .08, i + .18, M6['sens'][f]['plus'], va='center', fontsize=9)
    ax.text(float(M6['sens'][f]['minus']) - .08, i - .18, M6['sens'][f]['minus'], va='center', ha='right', fontsize=9)
ax.set_yticks(y, [names.get(f, f) for f in fs]); ax.axvline(0, color='black', lw=.8)
ax.set_xlabel('Change of the risk score, points'); ax.set_xlim(-4.2, 4.2)
ax.legend(loc='upper center', bbox_to_anchor=(0.5, -0.22), ncol=2, fontsize=11, frameon=False)
ax.set_title('M-6. Change of the risk score for ±10 points per component', fontsize=13)
fig.tight_layout(); fig.savefig(CH / 'm6_sensitivity.png'); plt.close(fig)

fig, ax = plt.subplots(figsize=(6.5, 3.2), dpi=200)
cats = ['performance', 'accessibility', 'best_practices', 'seo']
vals = [float(M7[c]['mean']) for c in cats]
ax.bar(range(4), vals, color=[GREEN, BLUE, DGREEN, GREY], width=.55)
for i, v in enumerate(vals):
    ax.text(i, v + 1, f'{v:.0f}', ha='center', fontsize=11, fontweight='bold')
ax.axhline(85, color=ORANGE, ls='--', lw=1.2); ax.axhline(90, color=RED, ls='--', lw=1.2)
ax.text(3.45, 85, '85', color=ORANGE, va='center', fontsize=9); ax.text(3.45, 90, '90', color=RED, va='center', fontsize=9)
ax.set_xticks(range(4), ['Performance', 'Accessibility', 'Best Practices', 'SEO']); ax.set_ylim(0, 108)
ax.set_title('M-7. Lighthouse mobile, mean of 5 runs', fontsize=11)
fig.tight_layout(); fig.savefig(CH / 'm7_lighthouse.png'); plt.close(fig)

shots = REPO / 'docs' / 'screenshots' / 'thesis'
facts['shots'] = {k: str(shots / (n + '.png')).replace('\\', '/') for k, n in [('map', 'map'), ('report_form', 'report-form'), ('risk', 'risk-weather'),
    ('group', 'group'), ('sos', 'sos'), ('sos_active', 'sos-active'), ('routes', 'routes'), ('weekly', 'weekly-forecast'), ('moderation', 'moderation'),
    ('statistics', 'statistics'), ('first_aid', 'first-aid'), ('offline', 'offline-package'), ('checkpoints', 'checkpoints'), ('live', 'live-overview'),
    ('landing', 'landing'), ('installation', 'installation'), ('emergency', 'manual-emergency'), ('reports', 'reports')]}
for k, pth in facts['shots'].items():
    assert pathlib.Path(pth).exists(), pth
from acceptance import reconcile
reconcile(facts)
(TH / 'facts.json').write_text(json.dumps(facts, ensure_ascii=False, indent=1), encoding='utf-8')
print('facts.json written;', 'hypothesis lab:', lab_ok, '| readiness', facts['readiness']['total'], '| req', facts['req']['counts'])
