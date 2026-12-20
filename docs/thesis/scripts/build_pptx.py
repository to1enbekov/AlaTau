"""Presentation for the pre-defence: 10 slides + backup, numbers from facts.json."""
import json, pathlib
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
m, meta = f['m'], f['meta']
GREEN, DG, INK, GREY, BG, RED, BLUE, ORANGE, WHITE = (RGBColor(0x34, 0xC7, 0x59), RGBColor(0x1E, 0x7F, 0x3B), RGBColor(0x1A, 0x1A, 0x1A),
    RGBColor(0x5B, 0x5B, 0x60), RGBColor(0xF7, 0xF7, 0xF7), RGBColor(0xFF, 0x3B, 0x30), RGBColor(0x00, 0x7A, 0xFF), RGBColor(0xFF, 0x95, 0x00), RGBColor(255, 255, 255))
FONT = 'Arial'
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
SW, SH = 13.333, 7.5


def box(slide, x, y, w, h, fill=None, line=None, radius=True):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    if radius:
        s.adjustments[0] = 0.08
    if fill is None:
        s.fill.background()
    else:
        s.fill.solid(); s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line; s.line.width = Pt(1.5)
    s.shadow.inherit = False
    return s


def text(slide, x, y, w, h, parts, size=20, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.05):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.05); tf.margin_top = tf.margin_bottom = Inches(0.03)
    tf.vertical_anchor = anchor
    if isinstance(parts, str):
        parts = [parts]
    for i, para in enumerate(parts):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.line_spacing = spacing
        runs = para if isinstance(para, list) else [(para, {})]
        for r in runs:
            if isinstance(r, str):
                r = (r, {})
            run = p.add_run(); run.text = r[0]
            fnt = run.font; fnt.name = FONT; fnt.size = Pt(r[1].get('size', size)); fnt.bold = r[1].get('bold', bold)
            fnt.color.rgb = r[1].get('color', color)
        p.space_after = Pt(6)
    return tb


def slide(title, n, notes, kicker=None):
    s = prs.slides.add_slide(BLANK)
    bg = s.background.fill; bg.solid(); bg.fore_color.rgb = BG
    box(s, 0, 0, 0.18, SH, fill=GREEN, radius=False)
    if kicker:
        text(s, 0.55, 0.2, 9, 0.4, kicker.upper(), size=18, color=DG, bold=True)
    text(s, 0.55, 0.55 if kicker else 0.35, 12.2, 1.15, title, size=28, bold=True, spacing=0.95)
    text(s, 11.9, 7.0, 1.2, 0.4, str(n), size=18, color=GREY, align=PP_ALIGN.RIGHT)
    text(s, 0.55, 7.0, 8, 0.4, 'AlaTau · pre-defence · ' + meta['city_year'], size=18, color=GREY)
    s.notes_slide.notes_text_frame.text = notes
    return s


def stat(s, x, y, w, big, label, color=DG):
    box(s, x, y, w, 1.9, fill=WHITE)
    text(s, x + 0.2, y + 0.12, w - 0.4, 0.9, big, size=44, bold=True, color=color)
    text(s, x + 0.2, y + 1.0, w - 0.4, 0.9, label, size=18, color=GREY)


def table(s, x, y, w, rows, widths, size=18, header_fill=DG, row_h=0.5):
    nr, nc = len(rows), len(rows[0])
    t = s.shapes.add_table(nr, nc, Inches(x), Inches(y), Inches(w), Inches(row_h * nr)).table
    tot = sum(widths)
    for i, wd in enumerate(widths):
        t.columns[i].width = Inches(w * wd / tot)
    for r in range(nr):
        for c in range(nc):
            cell = t.cell(r, c)
            val = rows[r][c]
            col = None
            if isinstance(val, tuple):
                val, col = val
            cell.text = str(val)
            cell.margin_left = cell.margin_right = Inches(0.08); cell.margin_top = cell.margin_bottom = Inches(0.04)
            cell.fill.solid(); cell.fill.fore_color.rgb = header_fill if r == 0 else (WHITE if r % 2 else RGBColor(0xEE, 0xF8, 0xF1))
            for p in cell.text_frame.paragraphs:
                for run in p.runs:
                    run.font.name = FONT; run.font.size = Pt(size); run.font.bold = (r == 0)
                    run.font.color.rgb = WHITE if r == 0 else (col or INK)
    return t


R = {r['id']: r for r in f['requirements']}
M1, M2, M3, M4, M5, M6, M7 = (m[k] for k in ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'])
rd = f['readiness']

# 1 Title
s = slide('AlaTau: a mobile platform for mountain tourism safety based on crowdsourcing and tourist group coordination', 1,
          f"Good morning. We are the team of group {meta['group']}, and our diploma project is AlaTau, a mobile platform for the safety of hikers "
          "in the mountains near Almaty. In one sentence: hikers report hazards on a shared map, the group sees each other live, and an SOS "
          "reaches the group in about a second. In the next ten minutes we will show the problem, our requirements and architecture, the key "
          "algorithms, and – most importantly – what we measured and what is still not verified. The two screenshots show the main map with crowdsourced hazards and the SOS screen of the released version.", kicker='Diploma project · pre-defence')
text(s, 0.55, 2.35, 7.2, 3.6, [
    [('Kanatbek Nurdos · Yeldossuly Suleimen', {'size': 22, 'bold': True})],
    [('Tajibayev Assylbek · Tazhgaliyev Tair', {'size': 22, 'bold': True})],
    [(f"Group {meta['group']} · {meta['university']}", {'size': 20, 'color': GREY})],
    [(f"Advisor: {meta['advisor']} {meta['advisor_position']}", {'size': 20, 'color': GREY})],
    [(f"Release {meta['version']} · {meta['site'].replace('https://', '')}", {'size': 20, 'color': DG, 'bold': True})],
], size=20)
s.shapes.add_picture(f['shots']['map'], Inches(8.6), Inches(1.75), height=Inches(5.1))
s.shapes.add_picture(f['shots']['sos'], Inches(10.95), Inches(1.75), height=Inches(5.1))

# 2 Problem
s = slide(f"Rescuers helped {f['context']['rescued']} people in the mountains of Almaty in 2025 – hazard information still travels by chat", 2,
          f"Why this topic. According to the Department of Emergency Situations of Almaty, in 2025 there were {f['context']['rescue_ops']} search and "
          f"rescue operations in the mountains of Almaty and {f['context']['rescued']} people were rescued. A fresh rockfall or a washed-out crossing is known "
          "only to those who saw it, and a group often discovers too late that a member has fallen behind or did not come back. Our aim is to "
          "combine crowdsourced, time-limited hazard reports with live coordination of one group and an SOS that works with poor connectivity. "
          "Our hypothesis is measurable: safety events reach the group within five seconds for 95 percent of events, at least five times faster "
          "than refreshing every 30 seconds, and at least 95 percent of offline reports are delivered after reconnection. If the hypothesis holds, a group learns about a hazard or an SOS while its members are still a few metres apart, instead of half a minute later.", kicker='Problem and aim')
stat(s, 0.55, 2.0, 3.0, f['context']['rescue_ops'], 'search-and-rescue operations, Almaty mountains, 2025', RED)
stat(s, 3.75, 2.0, 3.0, f['context']['rescued'], 'people rescued (Kazinform, 23.12.2025)', RED)
box(s, 7.0, 2.0, 5.8, 1.9, fill=WHITE)
text(s, 7.2, 2.1, 5.4, 1.8, [[('Aim: ', {'bold': True, 'color': DG}), ('one platform for crowdsourced hazards, live group coordination and an SOS that works with poor connectivity.', {})]], size=20)
box(s, 0.55, 4.2, 12.25, 2.5, fill=RGBColor(0xEE, 0xF8, 0xF1), line=GREEN)
text(s, 0.8, 4.35, 11.8, 2.3, [[('Hypothesis. ', {'bold': True, 'color': DG}),
     ('Realtime delivery with a local outbox brings a hazard report, a member position and an SOS to the group in ≤ 5 s for 95 % of events '
      '(p95 ≤ 5 s), at least 5 times faster than polling every 30 s, and delivers ≥ 95 % of reports created offline after reconnection.', {})]], size=22)

# 3 Analogues
s = slide('No analysed application joins crowdsourced hazards with control of one specific group', 3,
          "We compared AlaTau with four analogues. FriendHike already covers Almaty routes like BAO and Furmanov Peak, but it is about finding "
          "partners; hazard reports and SOS are not described. AllTrails Live Share sends your location to contacts with a link, which is "
          "one-to-many, not a group map. Varsom RegObs in Norway is the best example of crowdsourced hazard observation, but it serves national "
          "warning services, not groups. eQonaq registers foreign tourists in Kazakhstan. Our novelty is the combination for one group on one "
          "route: time-limited hazards with confirmation, separation warnings, escalation of a missed return and an SOS without mobile data. "
          "The individual techniques are known; we do not claim more. The comparison is based only on what the products document publicly; features that are not described are marked as such, not as missing.", kicker='Analogues and novelty')
Y, N = ('yes', DG), ('no', RED)
table(s, 0.55, 1.95, 12.25, [
    ['Capability', 'FriendHike', 'AllTrails', 'Varsom RegObs', 'AlaTau'],
    ['Crowdsourced hazards', ('not described', GREY), ('not in Live Share', GREY), Y, ('yes, TTL + votes', DG)],
    ['Live group map + warnings', ('group hikes', GREY), ('one-to-many link', GREY), N, ('yes', DG)],
    ['Missed return escalation', ('not described', GREY), ('end time shared', GREY), N, ('2 stages', DG)],
    ['SOS without mobile data', ('not described', GREY), ('not described', GREY), N, ('112 call + SMS', DG)],
    ['Ile-Alatau coverage', ('yes', DG), ('global', GREY), ('Norway', GREY), ('yes', DG)],
], [3.2, 2.2, 2.3, 2.3, 2.3], size=20, row_h=0.68)
text(s, 0.55, 6.3, 12.2, 0.5, 'eQonaq and Almaty Hike (registration services) complement AlaTau.', size=18, color=GREY)

# 4 Requirements
s = slide('Five key requirements have measurable thresholds – and each one was measured 30 times', 4,
          "From fifteen requirements in our SRS, these five carry the safety story. R-05: a report must reach a second group member within five "
          "seconds in at least 95 percent of cases. R-06: the same for member positions. R-07: the separation warning must fire within five seconds "
          "in at least 29 of 30 trials with at most one false alarm. R-08: SOS needs a three-second hold, and both the alarm and its cancellation "
          "must arrive within five seconds. R-09: at least 29 of 30 reports created without network must arrive after reconnection. All thresholds "
          "are written before the measurements in the specification; the full list of fifteen is in the backup slides. They also cover access control, moderation, the risk model, the forecast cache, languages, Lighthouse scores and push delivery.", kicker='Requirements (SRS)')
table(s, 0.55, 1.95, 12.25, [
    ['ID', 'Requirement', 'Threshold'],
    ['R-05', 'Realtime report delivery', '≥ 95 % of 30 reports at client B within 5 s'],
    ['R-06', 'Group member positions', '≥ 95 % of 30 updates within 5 s'],
    ['R-07', 'Separation warning', '≥ 29 of 30 detected within 5 s; ≤ 1 false alarm'],
    ['R-08', 'SOS and cancellation', '3-s hold; ≥ 95 % of 30 within 5 s; call + SMS fallback'],
    ['R-09', 'Offline submission', '≥ 29 of 30 queued reports delivered after reconnect'],
], [1.2, 4.0, 7.0], size=20, row_h=0.72)
text(s, 0.55, 6.3, 12.2, 0.5, 'Also: R-10 risk index · R-13 moderation · R-14 Lighthouse · R-15 push (15 in total)', size=18, color=GREY)

# 5 Architecture
s = slide('Three tiers – phone, Vercel, Supabase – and every requirement is anchored to a component', 5,
          "This is the architecture. On the phone runs one React application, either as an installed web app or as an Android APK. It contains "
          "the safety logic – risk index, separation detector, report lifecycle – and the offline layer: a service worker and an outbox in "
          "IndexedDB. Vercel only serves static files. Supabase holds the data: PostgreSQL with PostGIS and row-level security, Realtime over "
          "WebSocket that pushes changes to group members, a job every minute for expiry and escalation, and Edge Functions for push and weather. "
          "Outside the system boundary are map tiles, Open-Meteo, push services and the mobile network for 112 and SMS. If the network fails, "
          "actions wait in the outbox; call and SMS always stay available. The labels next to each block show which requirement is implemented there, so every requirement in the specification has a place on this diagram.", kicker='Architecture')
s.shapes.add_picture(str(TH / 'output' / 'architecture.png'), Inches(0.55), Inches(1.8), height=Inches(5.1))
text(s, 9.3, 1.85, 3.8, 5.0, [
    [('Phone', {'bold': True, 'color': DG})], 'R-05…R-11 logic, outbox, SOS, UI',
    [('Supabase', {'bold': True, 'color': BLUE})], 'R-02 RLS · R-03/04 RPC · R-05/06/08 Realtime · R-15 push',
    [('Vercel', {'bold': True, 'color': GREY})], 'R-14 static delivery',
    [('Protocols', {'bold': True})], 'HTTPS · WSS · Web Push · GSM'], size=18)

# 6 Key decision
s = slide('Three transparent rules decide what the group sees – all run on the phone, even offline', 6,
          "The key decisions. First, push instead of polling: Realtime sends a change to every subscribed member, so nobody has to refresh. "
          "Second, three small deterministic rules. A report is confirmed when the reputation-weighted sum of votes reaches one, so two average "
          "users confirm it, and it is closed at minus two, which makes removing a true warning harder than confirming it. The separation detector "
          "compares the distance to the leader with the leader's threshold and the distance to the track with 150 metres. The risk index is a "
          "weighted sum of five components; weather and hazards get 60 percent. We chose transparent formulas over a trained model because we have "
          "no incident data to train on, and every number on the screen can be explained. The index is a planning aid, not a probability of an accident, and the application says so next to the score.", kicker='Key decisions')
cols = [('Report lifecycle', 'S = Σ vᵢ·(0.5 + τᵢ/100)', ['confirmed at S ≥ 1', 'closed at S ≤ −2', 'TTL by type: 3 h … 720 h']),
        ('Separation detector', 'd(leader, member) > threshold', ['or > 150 m off the track', 'warns leader and member', f"lab: p95 {M5['p95']} s"]),
        ('Risk index', 'R = .32W + .28H + .16D + .14G + .10L', ['deterministic 30/30', f"p95 {M6['p95_ms']} ms", 'not a probability'])]
for i, (h, fml, items) in enumerate(cols):
    x = 0.55 + i * 4.15
    box(s, x, 1.95, 3.95, 4.7, fill=WHITE, line=GREEN)
    text(s, x + 0.2, 2.05, 3.6, 0.6, h, size=22, bold=True, color=DG)
    text(s, x + 0.2, 2.75, 3.6, 1.1, fml, size=20, bold=True)
    text(s, x + 0.2, 3.95, 3.6, 2.6, ['• ' + t for t in items], size=20)

# 7 Done
s = slide(f"The work is {rd['total']} % ready: the platform is released, field tests remain", 7,
          f"What is done. Using the weights from the guidelines, our readiness is {rd['total']} percent. The platform is released as version "
          f"{meta['version']} for the web and Android, the specification, architecture, measurements and this draft are complete. What remains: "
          "the field test on two phones in the mountains, e-mail delivery through our own SMTP server, push delivery to physical phones, and a "
          "pilot with participants. Verification has the lowest readiness, 75 percent, because the field evidence is missing. The table on the left uses the eight sections and weights of the methodological guidelines.", kicker='Readiness')
rows = [['Section', 'Weight', 'Ready']] + [[x['name'].split(':')[0].split(' (')[0], f"{x['weight']} %", f"{x['ready']} %"] for x in rd['sections']]
table(s, 0.55, 1.95, 8.3, rows, [5.6, 1.3, 1.4], size=18, row_h=0.55)
stat(s, 9.2, 1.85, 3.6, f"{rd['total']} %", 'total readiness (≥ 70 % required)', DG)
text(s, 9.2, 3.9, 3.7, 3.0, [[('Remaining', {'bold': True, 'color': RED})], '• field test, 2 phones', '• SMTP e-mail (R-01)', '• push on devices (R-15)', '• pilot with people'], size=20)

# 8 Results
s = slide(f"A report reaches the group in {M1['median']} s – {M1['ratio']}× faster than polling every 30 s", 8,
          f"Results. Each measurement was repeated 30 times against the hosted backend with two real accounts. Realtime delivered every report "
          f"in a median of {M1['median']} seconds, p95 {M1['p95']}; the same reports with 30-second polling needed a median of {M1['base_median']} seconds. "
          f"Positions had p95 {M2['p95']} seconds, SOS {M3['p95']}, cancellation {M3['c_p95']}. All {M4['delivered'].split('/')[0]} offline reports were "
          f"delivered after reconnection, p95 {M4['p95']} seconds. The separation detector fired {M5['detected']} of {M5['n']} times with {M5['false']} false alarms. "
          f"{f['tests']['passed']} of {f['tests']['total']} test cases passed; the two not run need physical devices. If needed we show the live demo or the video. The chart uses a logarithmic scale; the red dashed line is the five-second threshold.",
          kicker='Verification and results')
s.shapes.add_picture(str(TH / 'build' / 'charts' / 'm1_report_vs_polling.png'), Inches(0.55), Inches(1.85), width=Inches(6.6))
table(s, 7.4, 1.85, 5.4, [
    ['Measurement (n = 30)', 'p95'],
    ['Report, Realtime', f"{M1['p95']} s"],
    ['Report, polling 30 s', f"{M1['base_p95']} s"],
    ['Position', f"{M2['p95']} s"],
    ['SOS / cancel', f"{M3['p95']} / {M3['c_p95']} s"],
    ['Offline → delivered', f"{M4['delivered']}"],
    ['Separation, false', f"{M5['detected']}/30, {M5['false']}"],
], [3.4, 2.0], size=18, row_h=0.55)
text(s, 7.4, 5.85, 5.5, 1.0, f"Tests: {f['tests']['passed']}/{f['tests']['total']} passed · Lighthouse {M7['performance']['mean']}/{M7['accessibility']['mean']} · demo video ready", size=18, color=DG, bold=True)

# 9 Limitations
s = slide('Proven in the lab, not yet on phones in the mountains', 9,
          "Limitations. Both test clients ran on one computer with a stable connection, so the numbers are a lower bound; mountain networks are "
          "slower or absent. Offline mode was emulated in a browser, not a phone that loses coverage. Positions were simulated, so GPS error is not "
          f"included. With 30 trials the lower bound of the offline success rate is {M4['share_ci_low']} percent, so we can claim the series, not the "
          "population. Push to locked phones and e-mail delivery are not verified. On ethics: location is shared only with consent and only during "
          "a hike, medical data only during an SOS, the app never calls rescuers itself, and we used only synthetic data because the free database "
          "is outside Kazakhstan. Every limitation is listed in Chapter 5 of the draft together with the planned check.", kicker='Limitations, safety and ethics')
text(s, 0.55, 1.9, 6.3, 5.0, [[('Not verified / threats', {'bold': True, 'color': RED})],
    '• one host, stable network – lower bound', '• offline emulated in Chromium', '• simulated GPS positions',
    f"• 30/30 offline → lower 95 % bound {M4['share_ci_low']} %", '• push to locked phones (R-15)', '• external e-mail delivery (R-01)'], size=20)
text(s, 7.0, 1.9, 6.0, 5.0, [[('Safety and ethics', {'bold': True, 'color': DG})],
    '• GPS only with consent, only during a hike', '• medical card only during own SOS', '• 112 and SMS always started by the user',
    '• only synthetic data (server outside KZ)', '• field test only with written consent'], size=20)

# 10 Conclusion
c = f['req']['counts']
s = slide('Hypothesis confirmed in the lab; next step – field test on two phones', 10,
          f"Conclusion. The hypothesis is confirmed for the tested conditions: p95 delivery of {M1['p95']} seconds for reports, {M2['p95']} for positions "
          f"and {M3['p95']} for SOS, {M1['ratio']} times faster than polling, and all offline reports delivered. Of fifteen requirements, {c.get('met', 0)} are met in the "
          f"tested environment, {c.get('partially met', 0)} is partially met – e-mail sign-in – and {c.get('not verified', 0)} is not verified – push to physical phones. "
          "Before the final defence we will run the field test on an iPhone and an Android phone, connect our own SMTP, verify push delivery, and "
          "run a pilot with participants after their consent. Thank you, we are ready for your questions.", kicker='Conclusion and plan')
stat(s, 0.55, 1.9, 2.9, str(c.get('met', 0)), 'requirements met (lab)', DG)
stat(s, 3.6, 1.9, 2.9, str(c.get('partially met', 0)), 'partially met: R-01 e-mail', ORANGE)
stat(s, 6.65, 1.9, 2.9, str(c.get('not verified', 0)), 'not verified: R-15 push', RED)
text(s, 9.8, 1.9, 3.2, 2.0, [[('Hypothesis', {'bold': True, 'color': DG})], 'confirmed in the lab'], size=22)
text(s, 0.55, 4.15, 12.3, 2.7, [[('Plan before the final defence', {'bold': True, 'color': DG})],
    '1. Field test on iPhone + Android (GPS, background sharing, offline report, SOS SMS, battery)',
    '2. Own SMTP and e-mail sign-in in an installed PWA (R-01) · 3. Push on locked phones (R-15)',
    '4. Pilot with participants after consent · 5. Expert review of first-aid and Kazakh texts'], size=20)

# ---------- backup ----------
s = slide('Backup A. All 15 requirements and their status (1/2)', 11, 'Backup: status of requirements R-01 to R-08.', kicker='Backup')
col = {'met': DG, 'partially met': ORANGE, 'not verified': RED}
rows = [['ID', 'Capability', 'Status']] + [[r['id'], r['name'], (r['status'], col.get(r['status'], INK))] for r in f['requirements'][:8]]
table(s, 0.55, 1.7, 12.2, rows, [1.3, 7.5, 3.4], size=18, row_h=0.56)
s = slide('Backup A. All 15 requirements and their status (2/2)', 12, 'Backup: status of requirements R-09 to R-15.', kicker='Backup')
rows = [['ID', 'Capability', 'Status']] + [[r['id'], r['name'], (r['status'], col.get(r['status'], INK))] for r in f['requirements'][8:]]
table(s, 0.55, 1.7, 12.2, rows, [1.3, 7.5, 3.4], size=18, row_h=0.56)
s = slide('Backup B. Measurements with 30 repetitions', 13, 'Backup: measurement table with median, p95 and range.', kicker='Backup')
table(s, 0.55, 1.7, 12.2, [
    ['ID', 'Measurement', 'Median', 'p95', 'Range', 'Result'],
    ['M-1', 'Report, Realtime', f"{M1['median']} s", f"{M1['p95']} s", f"{M1['min']}–{M1['max']}", M1['share5'] + ' ≤ 5 s'],
    ['M-1b', 'Report, polling 30 s', f"{M1['base_median']} s", f"{M1['base_p95']} s", f"{M1['base_min']}–{M1['base_max']}", 'baseline'],
    ['M-2', 'Position', f"{M2['median']} s", f"{M2['p95']} s", f"{M2['min']}–{M2['max']}", M2['share5'] + ' ≤ 5 s'],
    ['M-3', 'SOS / cancel', f"{M3['median']} / {M3['c_median']} s", f"{M3['p95']} / {M3['c_p95']} s", '', M3['share5'] + ' ≤ 5 s'],
    ['M-4', 'Offline delivery', f"{M4['median']} s", f"{M4['p95']} s", f"{M4['min']}–{M4['max']}", M4['delivered']],
    ['M-5', 'Separation warning', f"{M5['median']} s", f"{M5['p95']} s", f"{M5['min']}–{M5['max']}", f"{M5['false']} false"],
    ['M-6', 'Risk index, ms', M6['median_ms'], M6['p95_ms'], '', f"{M6['identical']}/30 same"],
    ['M-7', 'Lighthouse (5 runs)', '', '', '', f"{M7['performance']['mean']}/{M7['accessibility']['mean']}/{M7['best_practices']['mean']}/{M7['seo']['mean']}"],
], [1.0, 3.3, 2.3, 2.3, 1.8, 2.3], size=18, row_h=0.56)
s = slide('Backup C. Algorithms in detail', 14, 'Backup: formulas of the risk index components and outbox back-off.', kicker='Backup')
text(s, 0.55, 1.8, 12.3, 5.0, [
    'W = min(100; max(100·[thunder]; 1.5(gust−15); 2(wind−10)) + 6·rain + 12·snow + 2·max(0; 5−T) + 20·[rain above freezing level])',
    'H = min(100; Σ s·ρ·exp(−age/TTL)·(0.5 + τ/100)),  s ∈ {8, 20, 45, 80},  ρ = 0.35 for unconfirmed remote',
    'D = 20 / 55 / 90;  G = mean(60·missing gear share + 40·(1 − experience/2)) + 25 if alone;  L: 0 → 100 in the last 2 h before sunset',
    'Red ≥ 65 or thunderstorm or critical report; yellow ≥ 35; no green without forecast',
    'Outbox retry delay = min(300 s; 2 s·2ⁿ); 10 attempts; SOS not sent after 2 h; cancel never before its SOS'], size=19)
s = slide(f"Backup D. Defect log: {f['defects']['total']} defects, {f['defects']['open']} open or partial", 15, 'Backup: open defects and examples of fixed ones.', kicker='Backup')
rows = [['ID', 'Severity', 'Description', 'Status']] + [[d['id'], d['severity'], d['description'], d['status']] for d in f['defects']['list'] if not d['status'].startswith('fixed')]
table(s, 0.55, 1.7, 12.2, rows, [1.1, 1.8, 6.0, 3.3], size=18, row_h=0.6)
text(s, 0.55, 5.2, 12.2, 1.5, f"Fixed: {f['defects']['total'] - f['defects']['open']} (e.g. silent expired sign-in link, GPS stall for guests, overlapping map labels, examples counted in risk). Full log: Appendix C.", size=18, color=GREY)
s = slide(f"Backup E. Sources: {f['sources']['total']} checked, {f['sources']['ok']} confirmed", 16, 'Backup: key sources; all references were checked by DOI or URL.', kicker='Backup')
text(s, 0.55, 1.8, 12.3, 5.0, [
    '• Kazinform (23.12.2025): 410 operations, 617 rescued in the mountains of Almaty in 2025',
    '• García et al., GVIDI – real-time monitoring of hiker groups, SoftwareX, 2023',
    '• Cicek, Kantarci – mobile crowdsensing in disaster management, Sensors, 2023',
    '• Esparza et al. – imbalance in crowdsourced reports, IJDRR, 2023',
    '• Calbimonte et al. – difficulty assessment of hiking trails, ENTER, 2021',
    '• Varsom RegObs (NVE), AllTrails Live Share, FriendHike, eQonaq, Almaty Hike',
    '• ISO/IEC/IEEE 29148:2018; RFC 6455, 8030, 8292; Supabase, PostGIS, Open-Meteo docs'], size=19)

out = TH / 'output' / 'Kanatbek_Nurdos_Prezentatsiya.pptx'
prs.save(out)
words = sum(len(sl.notes_slide.notes_text_frame.text.split()) for sl in list(prs.slides)[:10])
print('saved', out, 'slides', len(prs.slides), 'notes words (main)', words)
