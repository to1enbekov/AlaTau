"""One speech file per student: their slides (RU + EN), handover lines and the questions of their area.
Output: output/speech_parts/<Name>_speech.docx / .md. Text and owners come from speech.py and build_speech.py."""
import json, pathlib, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor

TH = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(TH / 'scripts'))
from speech import speech, questions, questions_en  # noqa: E402

f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
RU, EN = speech(f)
QR, QE = questions(f), questions_en(f)
src = (TH / 'scripts' / 'build_speech.py').read_text(encoding='utf-8')
ns = {'f': f, 'TH': TH}
exec(src[src.index("SLIDES = ["):src.index("\n\ndef slides_of")], ns)   # SLIDES, SPEAKERS, ROLES, N/S/A/T
SLIDES, SPEAKERS, ROLES = ns['SLIDES'], ns['SPEAKERS'], ns['ROLES']
SLIDES_EN = ['Title', 'Aim and objectives', 'Students in the team', 'Relevance', 'Object, subject, hypothesis', 'Analogues and novelty',
             'Roles and functions (use case)', 'System architecture', 'Key algorithms', 'Results: delivery of events', 'Results: the application',
             'Results: testing', 'Developed solution', 'Expected effect', 'Conclusions', 'Thank you']
N, S, A, T = ns['N'], ns['S'], ns['A'], ns['T']
FIRST = {N: 'Нурдос', S: 'Сулеймен', A: 'Асылбек', T: 'Тайр'}
FIRST_EN = {N: 'Nurdos', S: 'Suleimen', A: 'Assylbek', T: 'Tair'}
M4, M5 = f['m']['M4'], f['m']['M5']
# questions of the shared list, by owner (index in speech.questions)
OWN = {N: [0, 1, 4, 10], S: [2, 3, 5], A: [11], T: [6, 7, 8, 9]}
# extra questions for the front end, from the measured facts
EXTRA_RU = {A: [
    ('Как приложение работает без сети?', f"Оболочку приложения кэширует Service Worker, поэтому оно открывается без интернета. Отметки, сообщения, чек-ины и SOS сохраняются в очереди IndexedDB с уникальным UUID и отправляются автоматически, когда сеть появляется; повтор не создаёт дубликат. В замере все {M4['delivered']} отметок доставлены, p95 — {str(M4['p95']).replace('.', ',')} с после восстановления связи. Звонок 112 и SMS работают через мобильную сеть без интернета."),
    ('Как работает детектор отставания?', f"Он считается на телефоне: если расстояние до лидера больше порога, который задаёт лидер, или участник ушёл дальше 150 м от трека — предупреждение получают лидер и участник. В замере сработал {M5['detected']} раз из {M5['n']}, p95 {str(M5['p95']).replace('.', ',')} с, ложных срабатываний {M5['false']}."),
    ('Как установить приложение?', 'С сайта как PWA: на Android — кнопка «Установить», на iPhone — «Поделиться → На экран „Домой“». Для Android есть APK в GitHub Releases. Магазины приложений не нужны.'),
]}
EXTRA_EN = {A: [
    ('How does the app work without a network?', f"The service worker caches the app shell, so it opens without internet. Reports, messages, check-ins and SOS are stored in an IndexedDB queue with a unique UUID and sent automatically when the network returns; a repeat does not create a duplicate. In the measurement all {M4['delivered']} reports were delivered, p95 {M4['p95']} s after reconnection. The call to 112 and SMS work over the mobile network without internet."),
    ('How does the separation detector work?', f"It runs on the phone: if the distance to the leader exceeds the threshold set by the leader, or the member is more than 150 m from the track, both the leader and the member get a warning. In the measurement it fired {M5['detected']} times out of {M5['n']}, p95 {M5['p95']} s, with {M5['false']} false alarms."),
    ('How is the app installed?', 'From the website as a PWA: on Android the "Install" button, on iPhone "Share → Add to Home Screen". For Android there is also an APK in GitHub Releases. No app store is needed.'),
]}


def blocks(name):
    """Consecutive runs of slides owned by name, with who speaks before and after."""
    out, i = [], 0
    while i < len(SPEAKERS):
        if SPEAKERS[i] == name:
            j = i
            while j + 1 < len(SPEAKERS) and SPEAKERS[j + 1] == name:
                j += 1
            out.append((i, j, SPEAKERS[i - 1] if i else None, SPEAKERS[j + 1] if j + 1 < len(SPEAKERS) else None))
            i = j + 1
        else:
            i += 1
    return out


def secs(t):
    m, s = t.split(':')
    return int(m) * 60 + int(s)


def build(role):
    name, area_ru, area_en, did_ru, did_en, _, _ = role
    bl = blocks(name)
    total = sum(secs(RU[i][0]) for i in range(len(SPEAKERS)) if SPEAKERS[i] == name)
    slides = ', '.join(str(i + 1) for i in range(len(SPEAKERS)) if SPEAKERS[i] == name)
    qs_ru = [QR[k] for k in OWN[name]] + EXTRA_RU.get(name, [])
    qs_en = [QE[k] for k in OWN[name]] + EXTRA_EN.get(name, [])
    demo = name == A
    md = [f"# {name} — моя часть защиты", '', f"**Зона:** {area_ru}", '', f"**Что сделано в моей зоне:** {did_ru}", '',
          f"**Мои слайды:** {slides} · **время:** ~{total // 60}:{total % 60:02d}" + (' + живое демо 1–2 мин' if demo else ''), '']
    d = Document()
    st = d.styles['Normal']; st.font.name = 'Times New Roman'; st.font.size = Pt(14)
    for s_ in d.sections:
        s_.left_margin = s_.right_margin = Cm(2); s_.top_margin = s_.bottom_margin = Cm(1.6)
    d.add_heading(f"{name} — моя часть защиты", 0)
    for k, v in [('Зона', area_ru), ('Что сделано в моей зоне', did_ru), ('Мои слайды', f"{slides} · ~{total // 60}:{total % 60:02d}" + (' + живое демо 1–2 мин' if demo else ''))]:
        p = d.add_paragraph(); p.add_run(k + ': ').bold = True; p.add_run(v)

    def cue(p_text, md_list):
        p = d.add_paragraph(); r = p.add_run(p_text); r.italic = True; r.font.color.rgb = RGBColor(0x25, 0x63, 0xEB); r.font.size = Pt(12)
        md_list.append(f"*{p_text}*"); md_list.append('')

    for lang, texts, titles, first, h1, slide_w, before_w, after_w, end_w in [
            ('ru', RU, SLIDES, FIRST, 'Текст (RU)', 'Слайд', 'Начинаю после: {p} передаёт мне слово.', '→ Передать слово: «{t}» ({p}).', '→ Это конец выступления, после него — вопросы.'),
            ('en', EN, SLIDES_EN, FIRST_EN, 'Text (EN)', 'Slide', 'I start after {p} hands over to me.', '→ Hand over: "{t}" ({p}).', '→ This is the end of the talk; questions follow.')]:
        d.add_heading(h1, 1); md += [f"## {h1}", '']
        for i, j, prev, nxt in bl:
            if prev:
                cue(before_w.format(p=first[prev]), md)
            for k in range(i, j + 1):
                t, text = texts[k]
                d.add_heading(f"{slide_w} {k + 1}. {titles[k]} · {t}", 2); d.add_paragraph(text)
                md += [f"### {slide_w} {k + 1}. {titles[k]} · {t}", '', text, '']
            if demo and i <= 10 <= j:
                demo_t = ('Демо: телефон → «Отметка» → «Камнепад» → «Отправить»; на ноутбуке отметка появляется за ~1 с без обновления. Нет сети — включить видео crowdsourcing-live.mp4. SOS по-настоящему не отправлять.'
                          if lang == 'ru' else 'Demo: phone → "Report" → "Rockfall" → "Send"; on the laptop the report appears in about 1 s without a refresh. No network — play the video crowdsourcing-live.mp4. Do not send a real SOS.')
                cue(demo_t, md)
            if nxt:
                phrase = {'ru': {4: 'Об объекте и гипотезе расскажет Тайр', 5: 'Аналоги и новизну представит Нурдос', 6: 'Роли пользователей покажет Тайр',
                                 7: 'Об архитектуре расскажет Сулеймен', 10: 'Приложение покажет Асылбек', 11: 'О тестировании расскажет Тайр',
                                 12: 'Предложения и эффект представит Асылбек', 14: 'Выводы представит Тайр', 15: 'Завершит Нурдос'},
                          'en': {4: 'Tair will present the object and hypothesis', 5: 'Nurdos will present analogues and novelty', 6: 'Tair will show the user roles',
                                 7: 'Suleimen will present the architecture', 10: 'Assylbek will show the application', 11: 'Tair will present the testing',
                                 12: 'Assylbek will present the solution and its effect', 14: 'Tair will present the conclusions', 15: 'Nurdos will close'}}[lang][j + 1]
                cue(after_w.format(t=phrase, p=first[nxt]), md)
            else:
                cue(end_w, md)
    d.add_page_break()
    for h1, qs in (('Мои вопросы комиссии (RU)', qs_ru), ('My committee questions (EN)', qs_en)):
        d.add_heading(h1, 1); md += [f"## {h1}", '']
        for q, a in qs:
            p = d.add_paragraph(); p.add_run(q).bold = True
            d.add_paragraph(a)
            md += [f"**{q}**", '', a, '']
    tip = ('Подготовка: прочитать свой текст вслух 3 раза с таймером; уметь объяснить свою часть — что она делает, почему так и как проверена; '
           'на чужой вопрос не отвечать первым, а дополнять одной фразой.')
    d.add_paragraph(tip).italic = True; md += [f"*{tip}*", '']
    out = TH / 'output' / 'speech_parts'; out.mkdir(exist_ok=True)
    base = name.replace(' ', '_') + '_speech'
    d.save(out / (base + '.docx')); (out / (base + '.md')).write_text('\n'.join(md), encoding='utf-8')
    return base, slides, total, len(qs_ru)


for r in ROLES:
    print(*build(r))
