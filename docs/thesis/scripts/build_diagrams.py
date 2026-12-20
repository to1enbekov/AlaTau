"""Context, use case, activity and state diagrams (SVG in HTML), rendered to PNG/PDF by render.cjs.
Style follows the repository diagrams (docs/architecture/*.png): white page, green headings, rounded boxes."""
import pathlib, subprocess, html

TH = pathlib.Path(__file__).resolve().parents[1]
OUT = TH / 'build' / 'diagrams'
OUT.mkdir(parents=True, exist_ok=True)
G, NAVY, INK, MUTED, LINE, RED, ORANGE, BLUE, LIGHT = '#1E7F3B', '#1B2A4A', '#1A1A1A', '#5B5B60', '#9AA5B1', '#C00000', '#C25E00', '#1D4ED8', '#EEF8F1'
W, H = 1600, 1000


def page(fig, title, sub, body):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{{margin:0;width:{W}px;height:{H}px;background:#fff;font-family:Arial,Helvetica,sans-serif}}
.k{{position:absolute;left:48px;top:26px;font-size:15px;font-weight:700;color:{G};letter-spacing:.5px}}
.f{{position:absolute;right:48px;top:26px;font-size:15px;font-weight:700;color:{G}}}
h1{{position:absolute;left:48px;top:46px;margin:0;font-size:36px;color:#0f2a1c}}
.s{{position:absolute;left:50px;top:96px;font-size:16px;color:{MUTED}}}
svg{{position:absolute;left:0;top:0}} text{{font-family:Arial,Helvetica,sans-serif}}
</style></head><body><div class="k">ALATAU / SYSTEM DESIGN</div><div class="f">{fig}</div><h1>{title}</h1><div class="s">{sub}</div>
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>
<marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#3A3A3C"/></marker>
</defs>{body}</svg></body></html>"""


def t(x, y, s, size=15, color=INK, bold=False, anchor='middle'):
    lines = s.split('\n')
    out = ''
    for i, ln in enumerate(lines):
        out += f'<text x="{x}" y="{y + i * (size + 4)}" font-size="{size}" fill="{color}" font-weight="{700 if bold else 400}" text-anchor="{anchor}">{html.escape(ln)}</text>'
    return out


def box(x, y, w, h, fill='#fff', stroke=LINE, r=14, sw=2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>'


def arrow(x1, y1, x2, y2, dash=None, color='#3A3A3C'):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="2.2" marker-end="url(#a)"{d}/>'


def actor(x, y, name):
    return (f'<circle cx="{x}" cy="{y}" r="16" fill="none" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<line x1="{x}" y1="{y+16}" x2="{x}" y2="{y+58}" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<line x1="{x-24}" y1="{y+30}" x2="{x+24}" y2="{y+30}" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<line x1="{x}" y1="{y+58}" x2="{x-20}" y2="{y+88}" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<line x1="{x}" y1="{y+58}" x2="{x+20}" y2="{y+88}" stroke="{NAVY}" stroke-width="2.5"/>'
            + t(x, y + 114, name, 15, NAVY, True))


# ------------------------------------------------------------------ context
b = box(560, 360, 480, 250, LIGHT, G, 22, 3) + t(800, 455, 'AlaTau platform', 28, G, True) + t(800, 495, 'PWA / Android app + Supabase backend', 16, MUTED) + t(800, 525, 'hazard reports · group coordination · SOS', 16, MUTED)
ext = [(90, 170, 'Hiker / group leader', 'reports, votes, hikes,\npositions, SOS', 'map, warnings, risk index'),
       (90, 700, 'Moderator', 'moderation decisions,\nofficial warnings', 'review queue, statistics'),
       (1180, 170, 'Emergency contact', '', 'escalation messages\n(Web Push)'),
       (1180, 700, 'Rescue service 112', '', 'call and SMS started by\nthe user (GSM)'),
       (620, 150, 'Open-Meteo', '', 'hourly forecast (HTTPS)'),
       (620, 790, 'Map tiles (OpenFreeMap, AWS DEM)', '', 'vector and elevation tiles')]
for x, y, name, to_sys, from_sys in ext:
    w = 330 if x != 620 else 360
    b += box(x, y, w, 110, '#fff', NAVY, 14, 2) + t(x + w / 2, y + 45, name, 18, NAVY, True)
    note = to_sys or from_sys
    b += t(x + w / 2, y + 74, note.replace('\n', ' · '), 13.5, MUTED)
b += arrow(420, 225, 600, 380) + arrow(600, 400, 420, 250, '6 5')
b += arrow(420, 755, 600, 590) + arrow(600, 570, 420, 735, '6 5')
b += arrow(1040, 400, 1180, 240) + arrow(1040, 580, 1180, 740, '6 5')
b += arrow(800, 360, 800, 262) + arrow(800, 610, 800, 788)
b += t(800, 940, 'Solid arrow: data sent by the platform or to it · dashed: answers and notifications · Almaty Hike (official registration) has no data link with AlaTau', 14, MUTED)
(OUT / 'context.html').write_text(page('FIG. A', 'System context', 'AlaTau as one system and the people and services it interacts with', b), encoding='utf-8')

# ------------------------------------------------------------------ use case
b = box(330, 140, 940, 800, '#FBFDFB', G, 24, 3, '10 6') + t(800, 175, 'AlaTau', 22, G, True)
uc = [('View map, routes and risk index', 260), ('Submit a hazard report', 330), ('Confirm or deny a report', 400),
      ('Create a hike and invite members', 470), ('Join a hike and share location', 540), ('Receive separation warning', 610),
      ('Send and cancel SOS', 680), ('Mark the return', 750), ('Use offline demo mode', 820)]
uc2 = [('Moderate reports (three queues)', 330), ('Publish official warning', 420), ('View statistics', 510),
       ('Receive escalation message', 690)]
for name, y in uc:
    b += f'<ellipse cx="640" cy="{y}" rx="230" ry="28" fill="#fff" stroke="{NAVY}" stroke-width="2"/>' + t(640, y + 5, name, 15)
for name, y in uc2:
    b += f'<ellipse cx="1060" cy="{y}" rx="185" ry="28" fill="#fff" stroke="{NAVY}" stroke-width="2"/>' + t(1060, y + 5, name, 15)
b += actor(150, 230, 'Guest') + actor(150, 470, 'Hiker') + actor(150, 700, 'Group leader')
b += actor(1450, 330, 'Moderator') + actor(1450, 640, 'Emergency\ncontact')
for y in (260, 820):
    b += f'<line x1="180" y1="280" x2="410" y2="{y}" stroke="{LINE}" stroke-width="1.8"/>'
for y in (330, 400, 540, 610, 680, 750):
    b += f'<line x1="180" y1="510" x2="410" y2="{y}" stroke="{LINE}" stroke-width="1.8"/>'
for y in (470, 610, 750):
    b += f'<line x1="180" y1="740" x2="410" y2="{y}" stroke="{LINE}" stroke-width="1.8"/>'
for y in (330, 420, 510):
    b += f'<line x1="1420" y1="370" x2="1245" y2="{y}" stroke="{LINE}" stroke-width="1.8"/>'
b += f'<line x1="1420" y1="680" x2="1245" y2="690" stroke="{LINE}" stroke-width="1.8"/>'
b += t(800, 975, 'A group leader is a hiker who created the hike; a moderator is assigned by the administrator; an emergency contact must accept an invitation.', 14, MUTED)
(OUT / 'usecase.html').write_text(page('FIG. B', 'Use cases', 'Actors and the functions available to them', b), encoding='utf-8')

# ------------------------------------------------------------------ activity: submit a hazard report
def node(x, y, w, h, s, fill='#fff', stroke=NAVY):
    return box(x - w / 2, y - h / 2, w, h, fill, stroke, 16, 2) + t(x, y + 5 - (s.count('\n') * 9), s, 14.5)


def diamond(x, y, s):
    return f'<polygon points="{x},{y-38} {x+95},{y} {x},{y+38} {x-95},{y}" fill="#FFF8EC" stroke="{ORANGE}" stroke-width="2"/>' + t(x, y + 5, s, 13.5)


b = f'<circle cx="230" cy="170" r="16" fill="{INK}"/>' + arrow(230, 186, 230, 215)
b += node(230, 245, 260, 56, 'Tap "Report" on the map') + arrow(230, 273, 230, 312)
b += diamond(230, 350, 'Signed in?') + arrow(325, 350, 445, 350) + t(385, 340, 'no', 13, RED, True) + node(560, 350, 220, 56, 'Sign-in prompt\n(e-mail code)', '#FFF1F0', RED)
b += arrow(230, 388, 230, 430) + t(250, 415, 'yes', 13, G, True, 'start')
b += node(230, 460, 300, 56, 'Choose type and severity') + arrow(230, 488, 230, 525)
b += node(230, 555, 300, 56, 'Point from GPS or map pin') + arrow(230, 583, 230, 622)
b += diamond(230, 660, 'GPS ≤ 8 s?') + arrow(325, 660, 445, 660) + t(385, 650, 'no', 13, RED, True) + node(560, 660, 220, 56, '"Enable location"\nor use map pin', '#FFF1F0', RED)
b += arrow(230, 698, 230, 740) + t(250, 725, 'yes', 13, G, True, 'start')
b += node(230, 770, 300, 56, 'Send (UUID, time, altitude)') + arrow(380, 770, 600, 770)
b += diamond(700, 770, 'Network?') + arrow(700, 808, 700, 860) + t(718, 845, 'no', 13, RED, True, 'start')
b += node(700, 890, 300, 56, 'Store in IndexedDB outbox,\nshow "waiting to send"', '#FFF8EC', ORANGE)
b += f'<path d="M850,890 L930,890 L930,770 L795,770" fill="none" stroke="#3A3A3C" stroke-width="2.2" stroke-dasharray="6 5" marker-end="url(#a)"/>' + t(940, 840, 'on reconnect', 13, ORANGE, True, 'start')
b += arrow(795, 770, 795, 770)
b += arrow(700, 732, 700, 600) + t(718, 680, 'yes', 13, G, True, 'start')
b += node(700, 570, 300, 56, 'RPC report (HTTPS + JWT)') + arrow(850, 570, 960, 570)
b += diamond(1060, 570, '> 5 in 10 min?') + arrow(1060, 532, 1060, 470) + t(1078, 505, 'yes', 13, RED, True, 'start') + node(1060, 440, 230, 56, 'Rejected: rate limit', '#FFF1F0', RED)
b += arrow(1155, 570, 1255, 570) + t(1205, 560, 'no', 13, G, True)
b += diamond(1350, 570, 'Duplicate?') + t(1460, 610, 'same type, < 60 m, < 1 h', 12.5, MUTED, False, 'start')
b += arrow(1350, 532, 1350, 300) + t(1368, 420, 'yes', 13, ORANGE, True, 'start') + node(1350, 270, 250, 56, 'Return existing report', LIGHT, G)
b += arrow(1350, 608, 1350, 690) + t(1368, 655, 'no', 13, G, True, 'start')
b += node(1350, 720, 300, 56, 'Insert: remote if > 500 m;\nreview if photo or link') + arrow(1350, 748, 1350, 800)
b += node(1350, 830, 300, 56, 'Realtime event to the group;\nreport shown on the map', LIGHT, G) + arrow(1350, 858, 1350, 905)
b += f'<circle cx="1350" cy="922" r="16" fill="none" stroke="{INK}" stroke-width="3"/><circle cx="1350" cy="922" r="9" fill="{INK}"/>'
(OUT / 'activity.html').write_text(page('FIG. C', 'Activity: submitting a hazard report', 'Main flow and alternative branches: no sign-in, no GPS, no network, rate limit, duplicate', b), encoding='utf-8')

# ------------------------------------------------------------------ state diagram
def st(x, y, w, name, sub, col):
    return box(x, y, w, 90, col, col, 18, 2) + t(x + w / 2, y + 40, name, 20, '#fff', True) + t(x + w / 2, y + 66, sub, 14, '#fff')


b = f'<circle cx="110" cy="385" r="16" fill="{INK}"/>' + arrow(126, 385, 196, 385)
b += st(200, 340, 230, 'NEW', 'report accepted', '#5B5B60')
b += st(200, 610, 230, 'REVIEW', 'photo, link or spam word', ORANGE)
b += st(640, 200, 260, 'CONFIRMED', 'weighted votes S ≥ 1', G)
b += st(640, 470, 260, 'CLOSED', 'weighted votes S ≤ −2', RED)
b += st(1100, 200, 260, 'EXPIRED', 'TTL reached (3–720 h)', '#8E6A00')
b += st(1100, 600, 260, 'HIDDEN', 'moderator decision', NAVY)
b += arrow(110, 401, 200, 640)
b += arrow(430, 370, 640, 250) + t(530, 292, 'votes', 13, MUTED)
b += arrow(430, 400, 640, 510) + t(530, 472, 'votes', 13, MUTED)
b += arrow(900, 245, 1100, 245) + t(1000, 235, 'every minute: TTL', 13, MUTED)
b += arrow(315, 340, 315, 300) + f'<path d="M315,300 L315,150 L1230,150 L1230,200" fill="none" stroke="#3A3A3C" stroke-width="2.2" marker-end="url(#a)"/>' + t(760, 140, 'TTL reached without enough votes', 13, MUTED)
b += arrow(430, 655, 640, 280) + t(560, 420, 'moderator confirms', 13, MUTED)
b += arrow(430, 670, 1100, 650) + t(800, 680, 'moderator hides', 13, MUTED)
b += arrow(770, 290, 1180, 600, '6 5') + t(1010, 430, 'moderator hides', 13, MUTED)
b += box(200, 790, 1160, 130, '#F7F9FC', LINE, 14, 1.5)
b += t(220, 825, 'Rules: vote weight = 0.5 + reputation/100 (0–100, start 50); the author cannot vote; one vote per user and report.', 15, INK, False, 'start')
b += t(220, 855, 'Reputation of the author: +3 when confirmed, −5 when closed (remote report > 500 m: +1 / −2); a remote report counts 35 % in the risk index.', 15, INK, False, 'start')
b += t(220, 885, 'Closed, expired and hidden reports no longer change state and are excluded from the risk index and the active feed.', 15, INK, False, 'start')
(OUT / 'state.html').write_text(page('FIG. D', 'State machine of a hazard report', 'States stored in hazard_reports.status and the events that change them', b), encoding='utf-8')

render = TH / 'scripts' / 'render.cjs'
for n in ('context', 'usecase', 'activity', 'state'):
    subprocess.run(['node', str(render), str(OUT / f'{n}.html'), str(OUT / f'{n}.png'), '-', '2'], check=True)
print('diagrams rendered')
