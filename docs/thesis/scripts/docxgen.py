"""Small GOST 7.32 document builder on top of python-docx.

Source format (one block per paragraph, blocks separated by blank lines):
  # 1 TITLE            chapter / structural element (new page)
  ## 1.1 Title         subsection
  ### 1.1.1 Title      sub-subsection
  ::table key | Caption    table from data dict (see Builder.tables)
  ::figure path | Caption | width_cm
  ::eq latex-like text | label
  ::code path:start-end | Caption   code listing (appendix)
  ::pagebreak
  - item               bullet list item
  1) item              numbered list item
  plain text           paragraph; [@key] citations, {fact.path} placeholders,
                       <<fig:id>> / <<tab:id>> / <<eq:id>> references
"""
import re, json
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor, Emu

FONT = 'Times New Roman'


def set_cell_shading(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), hex_fill)
    tcPr.append(shd)


def set_repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader'); el.set(qn('w:val'), 'true'); trPr.append(el)


def keep_row_together(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:cantSplit'); el.set(qn('w:val'), 'true'); trPr.append(el)


def add_field(paragraph, instr, placeholder=''):
    run = paragraph.add_run()
    b = OxmlElement('w:fldChar'); b.set(qn('w:fldCharType'), 'begin'); run._r.append(b)
    run2 = paragraph.add_run()
    t = OxmlElement('w:instrText'); t.set(qn('xml:space'), 'preserve'); t.text = instr; run2._r.append(t)
    run3 = paragraph.add_run()
    s = OxmlElement('w:fldChar'); s.set(qn('w:fldCharType'), 'separate'); run3._r.append(s)
    paragraph.add_run(placeholder)
    run5 = paragraph.add_run()
    e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), 'end'); run5._r.append(e)


def table_borders(table, size=4):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = OxmlElement(f'w:{edge}')
        el.set(qn('w:val'), 'single'); el.set(qn('w:sz'), str(size)); el.set(qn('w:space'), '0'); el.set(qn('w:color'), '000000')
        borders.append(el)
    tblPr.append(borders)


def fix_table_width(table, widths_cm):
    tbl = table._tbl
    tblPr = tbl.tblPr
    for tag in ('w:tblW', 'w:tblLayout'):
        el = tblPr.find(qn(tag))
        if el is not None:
            tblPr.remove(el)
    tw = OxmlElement('w:tblW'); tw.set(qn('w:w'), str(int(sum(widths_cm) * 567))); tw.set(qn('w:type'), 'dxa'); tblPr.append(tw)
    lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); tblPr.append(lay)
    grid = tbl.tblGrid
    for i, gc in enumerate(grid.findall(qn('w:gridCol'))):
        if i < len(widths_cm):
            gc.set(qn('w:w'), str(int(widths_cm[i] * 567)))


def no_borders(table):
    tblPr = table._tbl.tblPr
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = OxmlElement(f'w:{edge}'); el.set(qn('w:val'), 'nil'); borders.append(el)
    tblPr.append(borders)


class Builder:
    def __init__(self, facts, refs, landscape=False, base_size=14, template=None):
        self.facts = facts
        self.refs = {r['key']: r for r in refs}
        self.cite_order = []
        self.iitu = template is not None
        self.doc = Document(template) if template else Document()
        self.base = base_size
        self.fig_n = {}; self.tab_n = {}; self.eq_n = {}
        self.chapter = '0'
        self.counters = {'fig': 0, 'tab': 0, 'eq': 0}
        self._setup()

    # ---------- styles ----------
    def _setup(self):
        if self.iitu:
            return self._setup_iitu()
        d = self.doc
        sec = d.sections[0]
        sec.page_width, sec.page_height = Cm(21), Cm(29.7)
        sec.left_margin, sec.right_margin = Cm(3), Cm(1.5)
        sec.top_margin, sec.bottom_margin = Cm(2), Cm(2)
        sec.header_distance, sec.footer_distance = Cm(1.25), Cm(1)
        st = d.styles['Normal']
        st.font.name = FONT; st.font.size = Pt(self.base)
        st.element.rPr.rFonts.set(qn('w:eastAsia'), FONT)
        pf = st.paragraph_format
        pf.first_line_indent = Cm(1.25); pf.line_spacing = 1.5
        pf.space_before = Pt(0); pf.space_after = Pt(0)
        pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        pf.widow_control = True
        for name, size, lvl in (('Heading 1', self.base, 1), ('Heading 2', self.base, 2), ('Heading 3', self.base, 3)):
            h = d.styles[name]
            h.font.name = FONT; h.font.size = Pt(size); h.font.bold = True; h.font.italic = False
            h.font.color.rgb = RGBColor(0, 0, 0)
            rpr = h.element.get_or_add_rPr()
            rf = rpr.find(qn('w:rFonts'))
            if rf is None:
                rf = OxmlElement('w:rFonts'); rpr.append(rf)
            for a in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
                rf.set(qn(a), FONT)
            for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
                if rf.get(qn(a)) is not None:
                    del rf.attrib[qn(a)]
            p = h.paragraph_format
            p.first_line_indent = Cm(1.25); p.left_indent = Cm(0)
            p.space_before = Pt(0 if lvl == 1 else 12); p.space_after = Pt(12)
            p.line_spacing = 1.5; p.keep_with_next = True
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        # captions
        cap = d.styles.add_style('GostCaption', 1)
        cap.base_style = st; cap.font.size = Pt(self.base)
        cap.paragraph_format.first_line_indent = Cm(0)
        cap.paragraph_format.line_spacing = 1.0
        for nm, sz in (('GostTable', 12), ('GostCode', 10)):
            s = d.styles.add_style(nm, 1)
            s.base_style = st; s.font.size = Pt(sz)
            s.paragraph_format.first_line_indent = Cm(0); s.paragraph_format.line_spacing = 1.0
            s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
        d.styles['GostCode'].font.name = 'Consolas'
        # TOC styles
        for i in (1, 2):
            try:
                t = d.styles[f'TOC {i}']
            except KeyError:
                t = d.styles.add_style(f'TOC {i}', 1)
            t.base_style = st
            t.paragraph_format.first_line_indent = Cm(0)
            t.paragraph_format.left_indent = Cm(0 if i == 1 else 0.6)
            t.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
            t.paragraph_format.line_spacing = 1.5
        # page numbers: footer centre, first page (title) hidden
        sec.different_first_page_header_footer = True
        fp = sec.footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        fp.paragraph_format.first_line_indent = Cm(0)
        add_field(fp, 'PAGE', '1')

    def _setup_iitu(self):
        """IITU pre-defence template (BirDen sample): TNR 14, justified, indent 1.27 cm, spacing from the
        template (1.08 lines, 8 pt after), centred bold section headings, bold subsection headings,
        margins 30/10/20/25 mm, page number in the template footer."""
        d = self.doc
        sec = d.sections[0]
        sec.left_margin, sec.right_margin, sec.top_margin, sec.bottom_margin = Cm(3), Cm(1), Cm(2), Cm(2.5)
        st = d.styles['Normal']
        st.font.name = FONT; st.font.size = Pt(self.base)
        pf = st.paragraph_format
        pf.first_line_indent = Cm(1.27); pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY; pf.widow_control = True
        for name, lvl in (('Heading 1', 1), ('Heading 2', 2), ('Heading 3', 3)):
            h = d.styles[name]
            h.font.name = FONT; h.font.size = Pt(self.base); h.font.bold = True; h.font.italic = False
            h.font.color.rgb = RGBColor(0, 0, 0)
            rpr = h.element.get_or_add_rPr()
            rf = rpr.find(qn('w:rFonts'))
            if rf is None:
                rf = OxmlElement('w:rFonts'); rpr.append(rf)
            for a in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
                rf.set(qn(a), FONT)
            for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
                if rf.get(qn(a)) is not None:
                    del rf.attrib[qn(a)]
            q = h.paragraph_format
            q.keep_with_next = True; q.left_indent = Cm(0)
            if lvl == 1:
                q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.first_line_indent = Cm(0)
                q.space_before = Pt(0); q.space_after = Pt(12)
            else:
                q.alignment = WD_ALIGN_PARAGRAPH.LEFT; q.first_line_indent = Cm(1.27)
                q.space_before = Pt(10); q.space_after = Pt(6)
        cap = d.styles.add_style('GostCaption', 1)
        cap.base_style = st; cap.font.size = Pt(self.base)
        cap.paragraph_format.first_line_indent = Cm(0); cap.paragraph_format.line_spacing = 1.0
        cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        for nm, sz in (('GostTable', 12), ('GostCode', 10)):
            x = d.styles.add_style(nm, 1)
            x.base_style = st; x.font.size = Pt(sz)
            x.paragraph_format.first_line_indent = Cm(0); x.paragraph_format.line_spacing = 1.0
            x.paragraph_format.space_after = Pt(0)
            x.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
        d.styles['GostCode'].font.name = 'Consolas'

    def front_section_break(self):
        """End the unnumbered front matter (title pages, assignment, schedule) and start the numbered part."""
        from docx.enum.section import WD_SECTION as WS
        self.doc.add_section(WS.NEW_PAGE)
        first = self.doc.sections[0]._sectPr
        for ref in first.findall(qn('w:footerReference')) + first.findall(qn('w:headerReference')):
            first.remove(ref)
        s0 = self.doc.sections[0]
        s0.right_margin, s0.bottom_margin = Cm(1.5), Cm(2)

    # ---------- text helpers ----------
    def fact(self, path):
        cur = self.facts
        for part in path.split('.'):
            if isinstance(cur, list):
                cur = cur[int(part)]
            else:
                cur = cur[part]
        return cur

    def expand(self, text):
        text = re.sub(r'\{([a-zA-Z_][\w\-]*(?:\.[\w\-]+)+)\}', lambda m: str(self.fact(m.group(1))), text)

        def cite(m):
            keys = [k.strip().lstrip('@') for k in m.group(1).split(';')]
            nums = []
            for k in keys:
                if k not in self.refs:
                    raise KeyError('unknown reference ' + k)
                if k not in self.cite_order:
                    self.cite_order.append(k)
                nums.append(self.cite_order.index(k) + 1)
            nums.sort()
            out, i = [], 0
            while i < len(nums):
                j = i
                while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
                    j += 1
                out.append(f'{nums[i]}–{nums[j]}' if j - i >= 2 else ', '.join(map(str, nums[i:j + 1])))
                i = j + 1
            return '[' + ', '.join(out) + ']'
        text = re.sub(r'\[(@[^\]]+)\]', cite, text)
        text = re.sub(r'<<fig:([\w\-]+)>>', lambda m: self.fig_n[m.group(1)], text)
        text = re.sub(r'<<tab:([\w\-]+)>>', lambda m: self.tab_n[m.group(1)], text)
        text = re.sub(r'<<eq:([\w\-]+)>>', lambda m: '(' + self.eq_n[m.group(1)] + ')', text)
        return re.sub(r"(?<=\d) %", "\u00a0%", text)

    def runs(self, p, text, size=None, bold=None):
        # **bold**, *italic*, `code`
        for part in re.split(r'(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)', text):
            if not part:
                continue
            if part.startswith('**'):
                r = p.add_run(part[2:-2]); r.bold = True
            elif part.startswith('*'):
                r = p.add_run(part[1:-1]); r.italic = True
            elif part.startswith('`'):
                r = p.add_run(part[1:-1]); r.font.name = 'Consolas'
                r.font.size = Pt((size or self.base) - 2)
            else:
                r = p.add_run(part)
            if size:
                r.font.size = Pt(size)
            if bold:
                r.bold = True
        return p

    def para(self, text, align=None, indent=True, size=None, bold=False, style=None, space_after=None, keep=False):
        p = self.doc.add_paragraph(style=style)
        if not indent:
            p.paragraph_format.first_line_indent = Cm(0)
        if align is None and 'https://' in text:
            align = 'left'
        if align == 'center':
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif align == 'left':
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        elif align == 'right':
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        if space_after is not None:
            p.paragraph_format.space_after = Pt(space_after)
        if keep:
            p.paragraph_format.keep_with_next = True
        self.runs(p, self.expand(text), size=size, bold=bold)
        return p

    def page_break(self):
        self.doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

    # ---------- structure ----------
    def heading(self, text, level, structural=False):
        appendix = None
        if level == 1:
            m = re.match(r'APPENDIX ([A-Z])\s+(.*)', text)
            if m:
                appendix = m
                self.chapter = m.group(1)
                self.counters = {'fig': 0, 'tab': 0, 'eq': 0}
            else:
                m = re.match(r'(\d+)\s', text)
                if m:
                    self.chapter = m.group(1)
                    self.counters = {'fig': 0, 'tab': 0, 'eq': 0}
        h = self.doc.add_heading(level=level)
        h.paragraph_format.page_break_before = (level == 1)
        if structural or appendix:
            h.alignment = WD_ALIGN_PARAGRAPH.CENTER
            h.paragraph_format.first_line_indent = Cm(0)
        if appendix:
            self.runs(h, f'APPENDIX {appendix.group(1)}')
            h.add_run().add_break()
            self.runs(h, self.expand(appendix.group(2)))
        else:
            self.runs(h, self.expand(text))
        return h

    def number(self, kind, ident):
        self.counters[kind] += 1
        n = f'{self.chapter}.{self.counters[kind]}'
        {'fig': self.fig_n, 'tab': self.tab_n, 'eq': self.eq_n}[kind][ident] = n
        return n

    def figure(self, path, caption, width_cm=15.5, ident=None, height_cm=None, page=False):
        n = self.number('fig', ident or path)
        p = self.doc.add_paragraph()
        if page:
            p.paragraph_format.page_break_before = True
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.space_before = Pt(6)
        if height_cm:
            p.add_run().add_picture(str(path), height=Cm(height_cm))
        else:
            p.add_run().add_picture(str(path), width=Cm(width_cm))
        c = self.doc.add_paragraph(style='GostCaption')
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER
        c.paragraph_format.space_after = Pt(12)
        self.runs(c, f'Figure {n} – ' + self.expand(caption))
        return n

    def table(self, header, rows, caption, ident=None, widths=None, size=12, bold_first_col=False, align=None):
        n = self.number('tab', ident or caption)
        c = self.doc.add_paragraph(style='GostCaption')
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER if self.iitu else WD_ALIGN_PARAGRAPH.LEFT
        c.paragraph_format.keep_with_next = True
        c.paragraph_format.space_before = Pt(6)
        self.runs(c, f'Table {n} – ' + self.expand(caption))
        t = self.doc.add_table(rows=1 + len(rows), cols=len(header))
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        table_borders(t)
        t.autofit = False
        total = 16.5
        if widths is None:
            widths = [total / len(header)] * len(header)
        else:
            s = sum(widths); widths = [w * total / s for w in widths]
        for r_i, values in enumerate([header] + rows):
            row = t.rows[r_i]
            keep_row_together(row)
            if r_i == 0:
                set_repeat_header(row)
            for c_i, v in enumerate(values):
                cell = row.cells[c_i]
                cell.width = Cm(widths[c_i])
                cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                p = cell.paragraphs[0]
                p.style = self.doc.styles['GostTable']
                if align and align[c_i] == 'r':
                    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                elif align and align[c_i] == 'c':
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                txt = self.expand(str(v))
                lines = txt.split('\n')
                for li, line in enumerate(lines):
                    if li:
                        p = cell.add_paragraph(style=self.doc.styles['GostTable'])
                    self.runs(p, line, size=size, bold=(r_i == 0) or (bold_first_col and c_i == 0))
        for c_i, w in enumerate(widths):
            for cell in t.columns[c_i].cells:
                cell.width = Cm(w)
        fix_table_width(t, widths)
        if len(rows) <= 14:
            for row in t.rows[:-1]:
                for cell in row.cells:
                    for p in cell.paragraphs:
                        p.paragraph_format.keep_with_next = True
        else:
            for row in t.rows[:2]:
                for cell in row.cells:
                    for p in cell.paragraphs:
                        p.paragraph_format.keep_with_next = True
        sp = self.doc.add_paragraph(); sp.paragraph_format.line_spacing = Pt(6) if self.iitu else 1.0
        sp.paragraph_format.space_after = Pt(0)
        return n

    def equation(self, text, ident):
        n = self.number('eq', ident)
        p = self.doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.space_before = Pt(6); p.paragraph_format.space_after = Pt(6)
        ts = p.paragraph_format.tab_stops
        ts.add_tab_stop(Cm(8.25), WD_TAB_ALIGNMENT.CENTER)
        ts.add_tab_stop(Cm(16.5), WD_TAB_ALIGNMENT.RIGHT)
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run('\t');
        self.runs(p, self.expand(text))
        p.add_run(f'\t({n})')
        return n

    def code(self, lines, caption):
        c = self.doc.add_paragraph(style='GostCaption')
        c.paragraph_format.keep_with_next = True
        self.runs(c, self.expand(caption))
        t = self.doc.add_table(rows=1, cols=1)
        table_borders(t)
        cell = t.rows[0].cells[0]
        cell.width = Cm(16.5)
        first = True
        for line in lines:
            p = cell.paragraphs[0] if first else cell.add_paragraph()
            first = False
            p.style = self.doc.styles['GostCode']
            r = p.add_run(line.rstrip('\n').replace('\t', '  ') or ' ')
            r.font.name = 'Consolas'; r.font.size = Pt(9)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(0)

    def bullet(self, text, numbered=None):
        p = self.doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(1.25)
        marker = f'{numbered}) ' if numbered else '– '
        self.runs(p, marker + self.expand(text))
        return p

    def toc(self, title=None):
        title = title or ('CONTENT' if self.iitu else 'CONTENTS')
        h = self.doc.add_paragraph()
        h.alignment = WD_ALIGN_PARAGRAPH.CENTER
        h.paragraph_format.first_line_indent = Cm(0)
        h.paragraph_format.page_break_before = True
        h.paragraph_format.space_after = Pt(12)
        r = h.add_run(title); r.bold = True
        p = self.doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(0)
        add_field(p, 'TOC \\o "1-2" \\h \\z \\u', 'Right-click to update the table of contents.')

    # ---------- source format ----------
    def render(self, source, tables, base_dir):
        blocks = [b.strip('\n') for b in re.split(r'\n\s*\n', source) if b.strip()]
        # first pass: pre-number figures/tables/equations so forward refs work
        self._prenumber(blocks)
        for b in blocks:
            if b.startswith('<!--'):
                continue
            if b.startswith('### '):
                self.heading(b[4:], 3)
            elif b.startswith('## '):
                self.heading(b[3:], 2)
            elif b.startswith('# '):
                t = b[2:]
                structural = not re.match(r'(\d+|APPENDIX)', t)
                self.heading(t, 1, structural=structural and not t.startswith('APPENDIX'))
            elif b.startswith('::table '):
                key, cap = [x.strip() for x in b[8:].split('|', 1)]
                spec = tables[key]
                self.table(spec['header'], spec['rows'], cap, ident=key, widths=spec.get('widths'),
                           size=spec.get('size', 12), align=spec.get('align'))
            elif b.startswith('::abbr '):
                self.para(b[7:], indent=False, align='left')
            elif b.strip() == '::references':
                for i, k in enumerate(self.cite_order, 1):
                    if self.iitu:
                        p = self.para(f'[{i}] ' + gost_ref(self.refs[k]), indent=False, align='left')
                        p.paragraph_format.left_indent = Cm(0.9); p.paragraph_format.first_line_indent = Cm(-0.9)
                    else:
                        self.para(f'{i}. ' + gost_ref(self.refs[k]), indent=True)
            elif b.startswith('::center '):
                self.para(b[9:], indent=False, align='center')
            elif b.strip() == '::shotgrid':
                self.shotgrid(self.facts['shotgrid'])
            elif b.startswith('::figure '):
                parts = [x.strip() for x in b[9:].split('|')]
                path, cap = self.expand(parts[0]), parts[1]
                w = float(parts[2]) if len(parts) > 2 else 15.5
                ident = parts[3] if len(parts) > 3 else path
                full = base_dir / path if not str(path).startswith(('C:', '/')) else path
                if len(parts) > 4 and parts[4] == 'page':
                    self.figure(full, cap, w, ident, height_cm=float(parts[2]), page=True)
                else:
                    self.figure(full, cap, w, ident)
            elif b.startswith('::eq '):
                txt, ident = [x.strip() for x in b[5:].rsplit('|', 1)]
                self.equation(txt, ident)
            elif b.startswith('::code '):
                spec, cap = [x.strip() for x in b[7:].split('|', 1)]
                path, rng = spec.rsplit(':', 1)
                a, z = map(int, rng.split('-'))
                lines = (getattr(self, 'repo', base_dir) / path).read_text(encoding='utf-8').splitlines()[a - 1:z]
                self.code(lines, cap)
            elif b.strip() == '::pagebreak':
                self.page_break()
            elif b.strip() == '::toc':
                self.toc()
            elif all(l.startswith('- ') for l in b.splitlines()):
                for l in b.splitlines():
                    self.bullet(l[2:])
            elif all(re.match(r'\d+\) ', l) for l in b.splitlines()):
                for l in b.splitlines():
                    m = re.match(r'(\d+)\) (.*)', l)
                    self.bullet(m.group(2), numbered=m.group(1))
            else:
                self.para(' '.join(l.strip() for l in b.splitlines()))

    def _prenumber(self, blocks):
        chapter, c = '0', {'fig': 0, 'tab': 0, 'eq': 0}
        for b in blocks:
            if b.startswith('# '):
                m = re.match(r'(\d+|APPENDIX ([A-Z]))\s?', b[2:])
                if m:
                    chapter = m.group(2) or m.group(1)
                    c = {'fig': 0, 'tab': 0, 'eq': 0}
            for kind, prefix, store in (('fig', '::figure ', self.fig_n), ('tab', '::table ', self.tab_n), ('eq', '::eq ', self.eq_n)):
                if b.startswith(prefix):
                    parts = [x.strip() for x in b[len(prefix):].split('|')]
                    if kind == 'fig':
                        ident = parts[3] if len(parts) > 3 else parts[0]
                    elif kind == 'tab':
                        ident = parts[0]
                    else:
                        ident = parts[-1]
                    c[kind] += 1
                    store[ident] = f'{chapter}.{c[kind]}'
        self._pre = (dict(self.fig_n), dict(self.tab_n), dict(self.eq_n))

    def shotgrid(self, items, per_row=3, width=5.0):
        rows = [items[i:i + per_row] for i in range(0, len(items), per_row)]
        for row in rows:
            t = self.doc.add_table(rows=2, cols=per_row)
            no_borders(t)
            t.alignment = WD_TABLE_ALIGNMENT.CENTER
            keep_row_together(t.rows[0])
            for c, (path, cap) in enumerate(row):
                n = self.number('fig', 'grid-' + path)
                cell = t.rows[0].cells[c]
                p = cell.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.paragraph_format.first_line_indent = Cm(0); p.paragraph_format.keep_with_next = True
                p.add_run().add_picture(path, width=Cm(width))
                cp = t.rows[1].cells[c].paragraphs[0]
                cp.style = self.doc.styles['GostTable']; cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
                self.runs(cp, f'Figure {n} – {cap}', size=11)
            sp = self.doc.add_paragraph(); sp.paragraph_format.space_after = Pt(6)

    def references(self, title='REFERENCES'):
        self.heading(title, 1, structural=True)
        for i, k in enumerate(self.cite_order, 1):
            r = self.refs[k]
            p = self.doc.add_paragraph()
            p.paragraph_format.first_line_indent = Cm(1.25)
            p.add_run(f'{i}. ' + gost_ref(r))
        return self.cite_order


def gost_ref(r):
    """GOST 7.1-2003 style entry (English-language edition)."""
    acc = r.get('accessed', '20.12.2026')
    if r['kind'] == 'doi' and r['key'] != 'iso29148':
        s = f"{r['author']} {r['title']} // {r['container']}. – {r['year']}."
        if r.get('pages'):
            s += f" – {r['pages']}."
        s += f" – DOI: {r['doi']}."
        return s
    if r['key'] == 'iso29148':
        return (f"ISO/IEC/IEEE 29148:2018. Systems and software engineering — Life cycle processes — Requirements engineering. – "
                f"Geneva: ISO/IEC/IEEE, 2018. – 104 p. – DOI: {r['doi']}.")
    if r['key'] == 'lim':
        return (f"{r['author']} {r['title']} // Applied Information Technology and Computer Science. – 2023. – Vol. 4, No. 2. – "
                f"P. 1807–1823. – URL: {r['url']} (accessed: {acc}).")
    if r['key'] in ('rfc6455', 'rfc8030', 'rfc8292'):
        num = r['title'].split('.')[0]
        return f"{r['author']} {r['title'].split('. ', 1)[1]}: {num}. – IETF, {r['year']}. – URL: {r['url']} (accessed: {acc})."
    year = f", {r['year']}" if r.get('year') else ''
    date = f" – {r['date']}." if r.get('date') else ''
    return f"{r['author']}. {r['title']} [Electronic resource]{year}.{date} – URL: {r['url']} (accessed: {acc})."
