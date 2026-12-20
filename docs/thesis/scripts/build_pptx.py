"""Pre-defence presentation in the IITU style of the sample (BirDen_presentation_predefence.pptx):
16:9 (10 × 5.625 in), dark-red title bar with a blue rule, white cards with coloured headers,
numbered circles, IITU logo on the title and closing slides. All numbers from facts.json."""
import json, pathlib
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
m, meta, rd = f['m'], f['meta'], f['readiness']
M1, M2, M3, M4, M5, M6, M7 = (m[k] for k in ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'])
C = lambda h: RGBColor.from_string(h)
RED, BLUE, NAVY, TEAL, AMBER, INK, MUTED, LINE, BG, WHITE, GREEN, DRED = (C('920000'), C('2563EB'), C('1B2A4A'), C('0891B2'), C('F59E0B'),
    C('1E293B'), C('64748B'), C('CBD5E1'), C('F8FAFC'), C('FFFFFF'), C('16A34A'), C('C00000'))
SANS, SERIF = 'Calibri', 'Times New Roman'
prs = Presentation(str(TH / 'templates' / 'iitu_pres_template.pptx'))
LAYOUT = prs.slide_layouts[0]
LOGO = str(TH / 'templates' / 'iitu_logo.png')
n_slide = [0]


def shape(s, x, y, w, h, fill=None, line=None, kind=MSO_SHAPE.RECTANGLE, lw=1.0):
    sh = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid(); sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line; sh.line.width = Pt(lw)
    sh.shadow.inherit = False
    return sh


def text(s, x, y, w, h, parts, size=13, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, font=SANS, italic=False, space=3):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = Inches(0.02)
    for i, para in enumerate([parts] if isinstance(parts, str) else parts):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.space_after = Pt(space)
        for r in (para if isinstance(para, list) else [(para, {})]):
            if isinstance(r, str):
                r = (r, {})
            run = p.add_run(); run.text = r[0]; ft = run.font
            ft.name = r[1].get('font', font); ft.size = Pt(r[1].get('size', size)); ft.bold = r[1].get('bold', bold)
            ft.italic = r[1].get('italic', italic); ft.color.rgb = r[1].get('color', color)
    return tb


def content(title, notes):
    s = prs.slides.add_slide(LAYOUT)
    s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
    shape(s, 0, 0, 10, 0.75, RED)
    shape(s, 0, 0.75, 10, 0.04, BLUE)
    text(s, 0.4, 0, 9.2, 0.75, title, 20, WHITE, True, anchor=MSO_ANCHOR.MIDDLE)
    n_slide[0] += 1
    text(s, 9.3, 5.3, 0.6, 0.25, str(n_slide[0]), 10, MUTED, align=PP_ALIGN.RIGHT)
    s.notes_slide.notes_text_frame.text = notes
    return s


def card(s, x, y, w, h, header=None, color=BLUE, hsize=13):
    shape(s, x, y, w, h, WHITE, LINE)
    if header:
        shape(s, x, y, w, 0.45, color)
        text(s, x, y, w, 0.45, header, hsize, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)


def num(s, x, y, k, color=AMBER, d=0.32):
    shape(s, x, y, d, d, color, kind=MSO_SHAPE.OVAL)
    text(s, x, y, d, d, str(k), 12, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)


def note(s, t):
    text(s, 0.3, 5.05, 9.0, 0.35, t, 11, MUTED, italic=True)


def pic(s, path, x, y, w=None, h=None):
    return s.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w) if w else None, Inches(h) if h else None)


def table(s, x, y, w, rows, widths, size=11.5, row_h=0.36, colour=None):
    t = s.shapes.add_table(len(rows), len(rows[0]), Inches(x), Inches(y), Inches(w), Inches(row_h * len(rows))).table
    for j, wd in enumerate(widths):
        t.columns[j].width = Inches(wd)
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            cl = t.cell(i, j); cl.text = str(v); cl.fill.solid(); cl.fill.fore_color.rgb = NAVY if i == 0 else (WHITE if i % 2 else C('EFF6FF'))
            for pp in cl.text_frame.paragraphs:
                for r in pp.runs:
                    r.font.size = Pt(size); r.font.name = SANS; r.font.bold = i == 0
                    r.font.color.rgb = WHITE if i == 0 else ((colour or {}).get(v, INK) if j == len(row) - 1 else INK)
    return t


TEAM = [t['full'] for t in f['team']]
# ---------------------------------------------------------------- 1 Title
s = prs.slides.add_slide(LAYOUT); n_slide[0] += 1
pic(s, LOGO, 0.18, 0.16, 0.98, 0.84)
text(s, 1.15, 0.22, 7.9, 0.6, ['FACULTY OF DIGITAL TECHNOLOGIES, CREATIVE INDUSTRIES, AND BUSINESS', 'DEPARTMENT OF COMPUTER ENGINEERING · SOFTWARE ENGINEERING'], 12, INK, font=SERIF, align=PP_ALIGN.CENTER, space=0)
ln = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(1.5), Inches(1.0), Inches(8.5), Inches(1.0)); ln.line.color.rgb = INK; ln.line.width = Pt(0.75)
text(s, 2.0, 1.15, 6.0, 0.55, 'DIPLOMA PROJECT', 28, DRED, True, PP_ALIGN.CENTER, font=SERIF)
text(s, 1.0, 1.8, 8.0, 1.2, meta['title_en'], 18, INK, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE, font=SERIF)
text(s, 0.43, 3.2, 7.6, 1.5, [[('Students: ', {'bold': True}), (', '.join(TEAM), {})],
                               [('Research Advisor: ', {'bold': True}), (f"{meta['advisor']} [position, degree – to be filled by the team]", {})],
                               [('Specialization: ', {'bold': True}), ('Software Engineering 6B06110 · group ' + meta['group'], {})]], 12, INK, font=SERIF, space=4)
pic(s, f['shots']['map'], 8.45, 2.95, h=1.85)
shape(s, 0, 4.88, 10, 0.75, RED)
text(s, 3.5, 4.98, 3.0, 0.5, 'Almaty, 2026', 14, WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, font=SERIF)
s.notes_slide.notes_text_frame.text = (
    f"Good morning. We are the team of group {meta['group']}, and our diploma project is AlaTau, a mobile platform for the safety of hikers in the "
    "mountains near Almaty. In one sentence: hikers report hazards on a shared map, the group sees each other live, and an SOS reaches the group in "
    "about a second. In the next ten minutes we show the problem, our requirements and architecture, the key algorithms and, most importantly, what we "
    "measured and what is still not verified.")

# ---------------------------------------------------------------- 2 Collage
s = prs.slides.add_slide(LAYOUT); n_slide[0] += 1
A = TH / 'build' / 'art'
for (p_, x, y, w, h) in [('furmanov.png', 0, 0, 6.07, 3.67), ('bao.png', 6.15, 0, 3.85, 1.83), ('talgar.png', 6.15, 1.91, 3.85, 1.76),
                         ('kok.png', 0, 3.75, 3.8, 1.875), ('panorama.png', 3.88, 3.75, 6.12, 1.875)]:
    pic(s, A / p_, x, y, w, h)
shape(s, 0.22, 2.5, 5.6, 1.05, INK)
text(s, 0.35, 2.53, 5.4, 1.0, [[(f"{f['context']['rescued']} people rescued", {'size': 26, 'bold': True, 'color': WHITE})],
                                [(f"in the mountains of Almaty in {f['context']['rescue_year']} (Kazinform, 23.12.2025)", {'size': 13, 'color': WHITE})]], font=SERIF, space=0)
s.notes_slide.notes_text_frame.text = (
    f"Why this topic. According to the Department of Emergency Situations of Almaty, in {f['context']['rescue_year']} there were {f['context']['rescue_ops']} "
    f"search and rescue operations in the mountains of Almaty and {f['context']['rescued']} people were rescued. The trails of Ile-Alatau National Park "
    "start right at the city, and conditions on them change fast. The illustrations show routes from our catalogue.")

# ---------------------------------------------------------------- 3 Problem
s = content('Hazard information travels by chat, and nobody watches the group on the trail',
            "A fresh rockfall or a washed-out crossing is known only to those who saw it; a group often discovers too late that a member has fallen "
            "behind or did not come back, and in many valleys there is no mobile data. Our aim is one platform that joins crowdsourced, time-limited "
            "hazard reports, live coordination of one group and an SOS that works with poor connectivity. The hypothesis is measurable: safety events "
            "reach the group within five seconds for 95 percent of events, at least five times faster than refreshing every 30 seconds, and at least "
            "95 percent of offline reports are delivered after reconnection.")
card(s, 0.3, 1.0, 4.45, 3.9, 'Problem', BLUE)
text(s, 0.5, 1.6, 4.05, 3.2, ['Warnings about rockfall, high water or storms stay in personal chats and lose their date.',
                              'The leader does not see that a member fell behind or left the track.',
                              'A missed return time is noticed late; in many valleys there is no mobile data.'], 14, INK, space=8)
card(s, 5.2, 1.0, 4.45, 3.9, 'Key points', NAVY)
for k, (h, t) in enumerate([('Who is affected', 'Hikers and group leaders in Ile-Alatau, their emergency contacts, moderators.'),
                            ('Goal', 'Crowdsourced hazards + live group coordination + SOS that works with poor connectivity.'),
                            ('Hypothesis', 'Realtime + outbox: p95 ≤ 5 s for reports, positions and SOS, ≥ 5× faster than 30-s polling; ≥ 95 % offline reports delivered.')], 1):
    y = 1.6 + (k - 1) * 1.1
    num(s, 5.35, y + 0.02, k)
    text(s, 5.78, y, 3.75, 0.3, h, 13, INK, True)
    text(s, 5.78, y + 0.3, 3.75, 0.75, t, 12, MUTED)

# ---------------------------------------------------------------- 4 Analogues
s = content('Existing apps share routes or locations; AlaTau joins hazards and group control',
            "We compared AlaTau with documented analogues. FriendHike covers Almaty routes like BAO and Furmanov Peak, but it is about finding partners; "
            "hazard reports and SOS are not described. AllTrails Live Share sends your location to contacts with a link, which is one-to-many, not a "
            "group map. Varsom RegObs in Norway is the best example of crowdsourced hazard observation, but it serves national warning services, not "
            "groups. Our novelty is the combination for one group on one route; the individual techniques are known.")
cols = [('01', 'FriendHike', 'Partners, group hikes, routes incl. BAO and Furmanov → hazards, SOS and return control not described.', NAVY),
        ('02', 'AllTrails Live Share', 'Location and planned route shared by link → one-to-many, no group map or warnings.', BLUE),
        ('03', 'Varsom RegObs', 'Crowdsourced snow, ice, water, landslide observations (Norway) → no groups, no SOS.', TEAL),
        ('04', 'AlaTau (ours)', 'Hazards with TTL + weighted votes, live group map with separation warnings, 2-stage return escalation, SOS without data.', AMBER)]
for i, (k, h, t, c_) in enumerate(cols):
    x = 0.28 + i * 2.38
    card(s, x, 1.0, 2.2, 3.8)
    shape(s, x, 1.0, 2.2, 0.6, c_)
    text(s, x, 1.0, 2.2, 0.6, k, 20, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
    text(s, x + 0.1, 1.68, 2.0, 0.45, h, 13, INK, True, PP_ALIGN.CENTER)
    text(s, x + 0.1, 2.2, 2.0, 2.5, t, 12, MUTED, align=PP_ALIGN.CENTER)
note(s, 'eQonaq (registration of foreign guests) and Almaty Hike (official route registration) complement, not replace, AlaTau.')

# ---------------------------------------------------------------- 5 Requirements
s = content(f"{f['req']['total']} measurable requirements; five key ones carry the safety story",
            "These five requirements carry the safety story: a report must reach a second group member within five seconds in at least 95 percent of cases, "
            "the same for positions, the separation warning within five seconds in 29 of 30 trials with at most one false alarm, SOS with a three-second hold "
            "and delivery of the alarm and its cancellation within five seconds, and the escalation of a missed return time in two stages. The full "
            "specification of sixteen requirements is in the backup slides and in the specification document.")
for k, (rid, t) in enumerate([('R-05', 'Realtime report delivery: ≥ 95 % of 30 reports at client B within 5 s; median below 30-s polling.'),
                              ('R-06', 'Group positions: two accounts in one private group; ≥ 95 % of 30 updates within 5 s.'),
                              ('R-07', 'Separation warning: ≥ 29 of 30 separations over 300 m within 5 s; ≤ 1 false alarm in 30 controls.'),
                              ('R-08', 'SOS and cancellation: 3-s hold; ≥ 95 % of 30 within 5 s; call 112 and SMS as manual fallback.'),
                              ('R-16', 'Return escalation: members at control time + reserve, emergency contacts 15 min later; each stage once.')], 1):
    y = 1.0 + (k - 1) * 0.8
    shape(s, 0.3, y, 9.4, 0.68, WHITE if k % 2 else C('EFF6FF'), LINE)
    num(s, 0.45, y + 0.13, k, DRED, 0.42)
    text(s, 1.05, y, 8.5, 0.68, [[(rid + '  ', {'bold': True}), (t, {})]], 13, INK, anchor=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------- 6 Architecture
s = content('Architecture: phone, static hosting and Supabase backend',
            "On the phone runs one React application, as an installed web app or an Android APK, with the safety logic and the offline layer. Vercel only "
            "serves static files. Supabase holds the data: PostgreSQL with PostGIS and row-level security, Realtime over WebSocket that pushes changes to "
            "group members, a job every minute for expiry and escalation, and Edge Functions for push and weather. Outside the system boundary are map "
            "tiles, Open-Meteo, push services and the mobile network for 112 and SMS. The labels show which requirement each component implements.")
pic(s, TH / 'output' / 'architecture.png', 0.95, 0.88, h=4.15)
note(s, 'Data flow: phone → HTTPS / WSS → Supabase → Realtime and Web Push to the group; 112 and SMS through the mobile network.')

# ---------------------------------------------------------------- 7 Key decisions
s = content('Push delivery and three transparent rules decide what the group sees',
            "The key decisions. First, push instead of polling: Realtime sends a change to every subscribed member. Second, three deterministic rules. A report "
            "is confirmed when the reputation-weighted sum of votes reaches one and closed at minus two, so removing a true warning is harder than confirming it. "
            "The separation detector compares the distance to the leader with the leader's threshold and the distance to the track with 150 metres. The risk "
            "index is a weighted sum of five components. We chose transparent formulas over a trained model because there are no incident data to train on. Escalation of a missed return time runs on the server every minute, so it works even when the phones of the group are switched off or out of coverage; the database test showed that each stage is created exactly once.")
shape(s, 0.3, 0.95, 9.4, 0.5, RED)
text(s, 0.45, 0.95, 9.1, 0.5, [[('FLOW:  ', {'bold': True}), ('from a hazard on the trail to a warning on every phone of the group', {})]], 13, WHITE, anchor=MSO_ANCHOR.MIDDLE)
blocks = [('Report', 'Type → point (GPS or map) → send; time and altitude automatic; offline → outbox.'),
          ('Votes and lifetime', 'S = Σ v·(0.5 + τ/100): confirmed at S ≥ 1, closed at S ≤ −2; TTL 3–720 h by type.'),
          ('Realtime push', f"Change event to all members: median {M1['median']} s vs {M1['base_median']} s with polling."),
          ('Separation rule', f"Distance to leader > threshold or > 150 m off track → warning (p95 {M5['p95']} s)."),
          ('Escalation (R-16)', 'Control time + reserve → members; +15 min → emergency contacts; once each.'),
          ('Why this choice', 'Explainable, runs offline on the phone, no training data needed; risk index is not a probability.')]
for i, (h, t) in enumerate(blocks):
    x = 0.3 + (i % 2) * 4.75; y = 1.6 + (i // 2) * 1.12
    shape(s, x, y, 4.65, 1.02, WHITE, LINE)
    num(s, x + 0.12, y + 0.12, i + 1, DRED)
    text(s, x + 0.55, y + 0.08, 4.0, 0.3, h, 13, INK, True)
    text(s, x + 0.55, y + 0.38, 4.0, 0.62, t, 11.5, MUTED)

# ---------------------------------------------------------------- 8 Readiness
s = content(f"Overall diploma project completion is {rd['total']} %",
            f"Using the weights of the guidelines, our readiness is {rd['total']} percent. The platform is released as version {meta['version']}; the "
            "specification, architecture, measurements and the draft are complete. What remains: the field test on two phones, e-mail delivery through our "
            "own SMTP server, push delivery to physical phones, a native-speaker review of the Kazakh text and a pilot with participants. Verification has "
            "the lowest readiness because the field evidence is missing. Every tile shows the weight from the guidelines and what is still missing, so the committee can check the total of 87 percent directly.")
short = ['Introduction', 'Sources and analogues', 'SRS and architecture', 'Methodology and ethics', 'Implementation', 'Verification', 'Conclusion', 'References, formatting']
for i, (sct, lab) in enumerate(zip(rd['sections'], short)):
    x = 0.3 + (i % 4) * 2.37; y = 1.0 + (i // 4) * 1.95
    card(s, x, y, 2.22, 1.8)
    col = GREEN if sct['ready'] >= 90 else (BLUE if sct['ready'] >= 80 else AMBER)
    text(s, x, y + 0.1, 2.22, 0.55, f"{sct['ready']} %", 26, col, True, PP_ALIGN.CENTER)
    text(s, x + 0.1, y + 0.68, 2.02, 0.32, lab, 12, INK, True, PP_ALIGN.CENTER)
    text(s, x + 0.1, y + 1.0, 2.02, 0.78, f"weight {sct['weight']} % · {sct['note']}", 9.5, MUTED, align=PP_ALIGN.CENTER)
note(s, f"Total = Σ weight × readiness = {rd['total_exact']} % (≥ 70 % required).")

# ---------------------------------------------------------------- 9 Results
s = content(f"A report reaches the group in {M1['median']} s, {M1['ratio']}× faster than polling every 30 s",
            f"Each measurement was repeated 30 times against the hosted backend with two authenticated accounts. Realtime delivered every report in a median "
            f"of {M1['median']} seconds, p95 {M1['p95']}; with 30-second polling the median was {M1['base_median']} seconds. Positions had p95 {M2['p95']} "
            f"seconds, SOS {M3['p95']}, cancellation {M3['c_p95']}. All offline reports were delivered after reconnection, p95 {M4['p95']} seconds. The "
            f"separation detector fired {M5['detected']} of {M5['n']} times with {M5['false']} false alarms. {f['tests']['passed']} of {f['tests']['total']} "
            "test cases passed; the ones not run need physical devices or a native speaker. The chart uses a logarithmic scale and the red line is the five-second threshold. If needed we show the live demo or the backup video.")
pic(s, TH / 'build' / 'charts' / 'm1_report_vs_polling.png', 0.25, 0.95, w=4.9)
table(s, 5.35, 1.0, 4.35, [('Measurement (n = 30)', 'p95', 'Result'), ('Report, Realtime', f"{M1['p95']} s", M1['share5'] + ' ≤ 5 s'),
                           ('Report, polling 30 s', f"{M1['base_p95']} s", 'baseline'), ('Position', f"{M2['p95']} s", M2['share5'] + ' ≤ 5 s'),
                           ('SOS / cancel', f"{M3['p95']} / {M3['c_p95']} s", M3['share5']), ('Offline → delivered', f"{M4['p95']} s", M4['delivered']),
                           ('Separation', f"{M5['p95']} s", f"{M5['false']} false")], [2.05, 1.15, 1.15])
shape(s, 0.3, 4.45, 9.4, 0.5, RED)
text(s, 0.45, 4.45, 9.2, 0.5, [[('Status:  ', {'bold': True}), (f"tests {f['tests']['passed']}/{f['tests']['total']} passed · Lighthouse {M7['performance']['mean']}/{M7['accessibility']['mean']} · hypothesis confirmed in the lab, field test pending", {})]], 12, WHITE, anchor=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------- 10 Limitations
s = content('Main limitations: lab network, emulated offline mode, no field test yet',
            "Both test clients ran on one computer with a stable connection, so the numbers are a lower bound; mountain networks are slower or absent. Offline "
            f"mode was emulated in a browser. Positions were simulated. With 30 trials the lower bound of the offline success rate is {M4['share_ci_low']} "
            "percent. Push to locked phones and e-mail delivery are not verified. On ethics: location is shared only with consent and only during a hike, "
            "medical data only during an SOS, the app never calls rescuers itself, and only synthetic data were used, because the free database is located outside Kazakhstan. Every limitation is listed in Section 2.10 of the report together with the planned check.")
for x, h, items in [(0.3, 'LIMITATIONS', ['Not tested yet: phones in the mountains, mobile networks, GPS error.', 'Offline mode emulated in Chromium; positions simulated.',
                                          f"30/30 offline → lower 95 % bound {M4['share_ci_low']} %.", 'Push to locked phones (R-15) and external e-mail (R-01) not verified; Kazakh review pending (R-12).']),
                    (5.2, 'SAFETY & ETHICS', ['GPS only with consent and only during a hike; hidden after 15 min.', 'Medical card visible only during own SOS.',
                                              'Call 112 and SMS always started by the user.', 'Only synthetic data (server outside Kazakhstan); field test only with written consent.'])]:
    card(s, x, 1.0, 4.5, 3.9)
    shape(s, x, 1.0, 4.5, 0.55, RED)
    text(s, x, 1.0, 4.5, 0.55, h, 14, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
    text(s, x + 0.2, 1.7, 4.1, 3.1, ['• ' + i_ for i_ in items], 12.5, INK, space=8)

# ---------------------------------------------------------------- 11 Conclusion
c = f['req']['counts']
s = content('Architecture and prototype are ready; next step is the field test on phones',
            f"Conclusion. The hypothesis is confirmed for the tested conditions. Of {f['req']['total']} requirements, {c.get('met', 0)} are met in the tested "
            f"environment, {c.get('partially met', 0)} are partially met and {c.get('not verified', 0)} is not verified. Before the final defence we will run the "
            "field test on an iPhone and an Android phone, connect our own SMTP, verify push delivery, get a native-speaker review and run a pilot with "
            "participants after their consent. Thank you, we are ready for your questions.")
items = [f"Requirement status: {c.get('met', 0)} of {f['req']['total']} met (lab); partially: R-01 e-mail, R-12 Kazakh review; not verified: R-15 push on devices.",
         f"Hypothesis: confirmed in the lab — p95 {M1['p95']} / {M2['p95']} / {M3['p95']} s, {M1['ratio']}× faster than polling, {M4['delivered']} offline delivered.",
         'Next step 1: field test on iPhone + Android (GPS, background sharing, offline report, SOS SMS, battery).',
         'Next step 2: own SMTP and e-mail sign-in in the installed PWA; push on locked phones.',
         'Next step 3: native-speaker review of Kazakh text; pilot with participants after consent.']
for k, t_ in enumerate(items, 1):
    y = 1.0 + (k - 1) * 0.8
    shape(s, 0.3, y, 9.4, 0.68, WHITE if k % 2 else C('EFF6FF'), LINE)
    num(s, 0.45, y + 0.13, k, DRED, 0.42)
    text(s, 1.05, y, 8.5, 0.68, t_, 12.5, INK, anchor=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------- 12 Thank you
s = prs.slides.add_slide(LAYOUT); n_slide[0] += 1
pic(s, LOGO, 0.18, 0.16, 0.98, 0.84)
ln = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(1.3), Inches(0.6), Inches(9.7), Inches(0.6)); ln.line.color.rgb = INK; ln.line.width = Pt(0.75)
text(s, 1.0, 1.9, 8.0, 0.8, 'Thank you for your attention!', 30, INK, True, PP_ALIGN.CENTER)
text(s, 1.0, 2.75, 8.0, 0.5, "Ready to answer the committee's questions", 16, INK, italic=True, align=PP_ALIGN.CENTER)
text(s, 1.0, 3.35, 8.0, 0.4, meta['site'].replace('https://', '') + '  ·  ' + meta['repo'].replace('https://', ''), 12, MUTED, align=PP_ALIGN.CENTER)
shape(s, 0, 4.88, 10, 0.75, RED)
s.notes_slide.notes_text_frame.text = 'Thank you. We are ready for your questions; backup slides follow.'

# ================================================================ backup
s = content('Students in a team:', 'Backup: the team and the allocation of work (to be confirmed by the team).')
roles = [('Kanatbek Nurdos', 'Role: lead, literature and methodology', 'Literature review, study plan, measurement requirements'),
         ('Yeldossuly Suleimen', 'Role: backend developer', 'Database, RLS, RPC, pg_cron, Edge Functions'),
         ('Tajibayev Assylbek', 'Role: mobile developer', 'Map, group, SOS screens, offline mode, PWA and APK'),
         ('Tazhgaliyev Tair', 'Role: requirements and testing', 'SRS, traceability, test cases, field-test protocol')]
for i, (nm, rl, tk) in enumerate(roles):
    x = 0.3 + i * 2.38
    card(s, x, 0.95, 2.22, 4.0)
    shape(s, x + 0.1, 1.05, 2.02, 2.0, C('E2E8F0'))
    text(s, x + 0.1, 1.05, 2.02, 2.0, 'photo', 12, MUTED, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, italic=True)
    text(s, x + 0.12, 3.15, 2.0, 1.75, [[(nm, {'bold': True, 'size': 12})], [(rl, {'bold': True, 'size': 11})], [(tk, {'size': 11})]], 11, INK, font=SERIF, space=2)
note(s, 'Roles follow the 30 % report; the team confirms the final roles and adds photos.')

s = content('System architecture', 'Backup: the three tiers of the system with the main components.')
for x, head, items, col in [(0.3, 'CLIENT (phone)', [('PWA / Android APK', 'React, MapLibre 3D map'), ('Safety logic', 'risk index · separation · lifecycle'), ('Offline layer', 'service worker · IndexedDB outbox')], BLUE),
                            (3.55, 'SUPABASE', [('Auth + Data API', 'e-mail code → JWT · RPC'), ('PostgreSQL + PostGIS', 'RLS on every table'), ('Realtime · pg_cron', 'WebSocket · every minute')], NAVY),
                            (6.8, 'EXTERNAL', [('Map tiles · Open-Meteo', 'OpenFreeMap · AWS DEM · forecast'), ('Push services', 'Web Push, VAPID'), ('Mobile network', '112 call · SMS (user action)')], TEAL)]:
    text(s, x, 0.9, 2.9, 0.3, head, 12, MUTED, True, PP_ALIGN.CENTER)
    for k, (h, t_) in enumerate(items):
        y = 1.25 + k * 1.15
        shape(s, x, y, 2.9, 1.0, col, kind=MSO_SHAPE.ROUNDED_RECTANGLE)
        text(s, x + 0.1, y + 0.08, 2.7, 0.4, h, 13, WHITE, True, PP_ALIGN.CENTER)
        text(s, x + 0.1, y + 0.48, 2.7, 0.45, t_, 11, WHITE, align=PP_ALIGN.CENTER)
for x in (3.22, 6.47):
    a = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(2.75), Inches(x + 0.3), Inches(2.75)); a.line.color.rgb = INK; a.line.width = Pt(2)
note(s, 'HTTPS · WSS (Realtime) · Web Push · GSM — see architecture.png for protocols and requirement tags.')

s = content('Three roles in one app, plus emergency contacts', 'Backup: roles and what each can do.')
for i, (h, sub, items, col) in enumerate([('Hiker', 'Everyone who signs in', ['Marks a hazard on the map', 'Confirms or denies reports', 'Joins a hike, shares GPS, sends SOS'], BLUE),
                                          ('Group leader', 'Creates a hike', ['Sets route, control time, threshold', 'Invites by link or QR', 'Sees warnings, sends "Regroup!"'], TEAL),
                                          ('Moderator', 'Rescuer or admin', ['Three queues: review, active, closed', 'Hides false reports', 'Publishes official warnings'], AMBER)]):
    x = 0.3 + i * 3.17
    shape(s, x, 0.95, 3.0, 0.65, col)
    text(s, x, 0.95, 3.0, 0.65, [[(h, {'bold': True, 'size': 15, 'color': WHITE})], [(sub, {'size': 11, 'color': WHITE})]], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, space=0)
    for k, it in enumerate(items):
        shape(s, x, 1.75 + k * 0.8, 3.0, 0.68, WHITE, LINE)
        text(s, x + 0.1, 1.75 + k * 0.8, 2.8, 0.68, it, 12, INK, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
shape(s, 0.3, 4.3, 9.4, 0.5, NAVY)
text(s, 0.3, 4.3, 9.4, 0.5, 'One sign-in by e-mail code · access decided by row-level security · emergency contacts receive escalation messages', 12, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)

s = content('Life cycle of a hazard report', 'Backup: states of a report and the rules that move it.')
for nm, sub, x, y, col in [('NEW', 'report sent', 0.35, 1.9, MUTED), ('CONFIRMED', 'S ≥ 1', 3.0, 1.9, GREEN), ('CLOSED', 'S ≤ −2', 5.65, 1.9, DRED),
                           ('EXPIRED', 'TTL reached', 3.0, 3.55, AMBER), ('HIDDEN', 'by moderator', 5.65, 3.55, NAVY)]:
    shape(s, x, y, 2.0, 0.8, col)
    text(s, x, y, 2.0, 0.8, [[(nm, {'bold': True, 'size': 13, 'color': WHITE})], [(sub, {'size': 11, 'color': WHITE})]], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, space=0)
for x1, y1, x2, y2 in [(2.35, 2.3, 3.0, 2.3), (5.0, 2.3, 5.65, 2.3), (4.0, 2.7, 4.0, 3.55), (2.35, 2.5, 3.0, 3.8)]:
    a = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2)); a.line.color.rgb = INK; a.line.width = Pt(1.75)
text(s, 7.9, 1.9, 1.9, 2.5, ['Vote weight 0.5 + τ/100', 'Author cannot vote', 'Remote > 500 m: weight 35 %', 'TTL 3–720 h by type', 'Duplicate < 60 m, < 1 h merged'], 11, INK, space=6)
shape(s, 0.3, 4.6, 9.4, 0.4, C('EFF6FF'), LINE)
text(s, 0.3, 4.6, 9.4, 0.4, 'Reputation: +3 when confirmed, −5 when closed (remote +1 / −2); range 0–100, start 50', 11.5, INK, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

s = content(f"All {f['req']['total']} requirements and their status", 'Backup: status of every requirement after verification.')
colour = {'met': GREEN, 'partially met': AMBER, 'not verified': DRED}
for half, reqs in enumerate([f['requirements'][:8], f['requirements'][8:]]):
    table(s, 0.3 + half * 4.75, 0.95, 4.6, [('ID', 'Capability', 'Status')] + [(r['id'], r['name'], r['status']) for r in reqs], [0.65, 2.65, 1.3], 11, 0.42, colour)

s = content('Measurements with 30 repetitions', 'Backup: measurement table with median, p95 and range.')
table(s, 0.3, 0.95, 9.4, [('ID', 'Measurement', 'Median', 'p95', 'Result'),
                          ('M-1', 'Report, Realtime', f"{M1['median']} s", f"{M1['p95']} s", M1['share5'] + ' ≤ 5 s'),
                          ('M-1b', 'Report, polling 30 s', f"{M1['base_median']} s", f"{M1['base_p95']} s", 'baseline'),
                          ('M-2', 'Position', f"{M2['median']} s", f"{M2['p95']} s", M2['share5'] + ' ≤ 5 s'),
                          ('M-3', 'SOS / cancellation', f"{M3['median']} / {M3['c_median']} s", f"{M3['p95']} / {M3['c_p95']} s", M3['share5'] + ' ≤ 5 s'),
                          ('M-4', 'Offline delivery', f"{M4['median']} s", f"{M4['p95']} s", M4['delivered']),
                          ('M-5', 'Separation warning', f"{M5['median']} s", f"{M5['p95']} s", f"{M5['false']} false"),
                          ('M-6', 'Risk index, ms', M6['median_ms'], M6['p95_ms'], f"{M6['identical']}/30 identical"),
                          ('M-7', 'Lighthouse (5 runs)', '–', '–', f"{M7['performance']['mean']}/{M7['accessibility']['mean']}/{M7['best_practices']['mean']}/{M7['seo']['mean']}")],
      [0.8, 3.2, 1.7, 1.7, 2.0], 12, 0.42)
note(s, 'p95 = nearest rank (29th of 30); CI of the median by bootstrap; raw data in docs/evidence/*.csv.')

for title_, keys in [('Prototype screens (1/2): map, report, group, SOS', ['map', 'report_form', 'group', 'sos']),
                     ('Prototype screens (2/2): risk, seven days, first aid, moderation', ['risk', 'weekly', 'first_aid', 'moderation'])]:
    s = content(title_, 'Backup: screenshots of the English interface of version ' + meta['version'] + '.')
    for i, k in enumerate(keys):
        pic(s, f['shots'][k], 0.55 + i * 2.35, 0.95, h=4.3)

out = TH / 'output' / 'AlaTau_presentation_predefence.pptx'
prs.save(out)
words = sum(len(sl.notes_slide.notes_text_frame.text.split()) for sl in list(prs.slides)[:12])
print('saved', out, 'slides', len(prs.slides), 'notes words (main)', words)
