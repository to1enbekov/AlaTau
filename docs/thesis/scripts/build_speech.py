"""Defence speech (RU, with EN version), Q&A preparation and demo plan → output/Speech_Defence.docx and .md."""
import json, pathlib
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from speech import speech, questions

TH = pathlib.Path(__file__).resolve().parents[1]
f = json.loads((TH / 'facts.json').read_text(encoding='utf-8'))
RU, EN = speech(f)
Q = questions(f)
SLIDES = ['Титульный слайд', 'Цель и задачи', 'Студенты в группе', 'Актуальность', 'Объект, предмет, гипотеза', 'Аналоги и новизна',
          'Роли и функции (use case)', 'Архитектура системы', 'Ключевые алгоритмы', 'Результаты: доставка событий', 'Результаты: приложение',
          'Результаты: тестирование', 'Разработанные предложения', 'Ожидаемый эффект', 'Выводы', 'Благодарим за внимание']
SPEAKERS = ['Kanatbek Nurdos'] * 3 + ['Tazhgaliyev Tair'] * 3 + ['Yeldossuly Suleimen'] * 3 + ['Tajibayev Assylbek'] * 3 + ['Kanatbek Nurdos'] * 4
DEMO = ['До защиты: открыть сайт и офлайн-демо на ноутбуке, войти на телефоне и ноутбуке в один поход, проверить интернет; держать видео из папки demo открытым во второй вкладке.',
        'Сценарий (1–2 минуты): на телефоне — «Отметка» → тип «Камнепад» → серьёзность → «Отправить».',
        'На ноутбуке отметка появляется на карте без обновления страницы (≈ 1 с) — это и есть измерение M-1.',
        'Если есть время: включить режим полёта на телефоне, создать отметку — она в очереди «ожидает отправки»; выключить режим полёта — отметка уходит.',
        'Если интернет не работает: Профиль → «Демо» — офлайн-симуляция группы из 4 человек (отставание, камнепад, SOS) или видео.',
        'SOS по-настоящему не отправлять и 112 не звонить — показать экран и объяснить.']


def md():
    out = ['# Речь на предзащите — AlaTau', '', f"Регламент ≈ 10 минут (16 слайдов + запасные). Все числа взяты из facts.json. Распределение по докладчикам — предложение, команда может поменять.", '']
    for i, ((t, text), title) in enumerate(zip(RU, SLIDES)):
        out += [f"## Слайд {i + 1}. {title} · {t} · {SPEAKERS[i]}", '', text, '']
    out += ['# Демонстрация', ''] + [f"{i + 1}. {d}" for i, d in enumerate(DEMO)] + ['', '# Вопросы комиссии — готовые ответы', '']
    for q, a in Q:
        out += [f"**{q}**", '', a, '']
    out += ['# Speech in English (if the committee asks)', '']
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES)):
        out += [f"**Slide {i + 1}** ({t}). {text}", '']
    (TH / 'output' / 'Speech_Defence.md').write_text('\n'.join(out), encoding='utf-8')


def docx():
    d = Document()
    st = d.styles['Normal']; st.font.name = 'Times New Roman'; st.font.size = Pt(14)
    for s in d.sections:
        s.left_margin = s.right_margin = Cm(2); s.top_margin = s.bottom_margin = Cm(1.8)
    d.add_heading('Речь на предзащите дипломного проекта AlaTau', 0)
    d.add_paragraph('Регламент ≈ 10 минут. Говорить спокойно, смотреть на комиссию, слайд — опора, а не текст для чтения. Распределение по докладчикам — предложение.').italic = True
    for i, ((t, text), title) in enumerate(zip(RU, SLIDES)):
        h = d.add_heading(f"Слайд {i + 1}. {title}", 2)
        p = d.add_paragraph(); r = p.add_run(f"{t} · {SPEAKERS[i]}"); r.italic = True; r.font.size = Pt(11); r.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
        d.add_paragraph(text)
    d.add_page_break(); d.add_heading('Демонстрация (одна сцена + запасной вариант)', 1)
    for x in DEMO:
        d.add_paragraph(x, style='List Number')
    d.add_page_break(); d.add_heading('Вопросы комиссии — готовые ответы', 1)
    for q, a in Q:
        p = d.add_paragraph(); p.add_run(q).bold = True
        d.add_paragraph(a)
    d.add_page_break(); d.add_heading('Speech in English', 1)
    for i, ((t, text), title) in enumerate(zip(EN, SLIDES)):
        p = d.add_paragraph(); p.add_run(f"Slide {i + 1} ({t}). ").bold = True; p.add_run(text)
    d.save(TH / 'output' / 'Speech_Defence.docx')


md(); docx()
words = sum(len(t.split()) for _, t in RU)
print('speech saved,', words, 'words RU (~', round(words / 120, 1), 'min at 120 wpm)')
