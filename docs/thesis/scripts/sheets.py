"""Render PDF pages into contact sheets for visual review: python sheets.py file.pdf outprefix [per_sheet] [zoom]"""
import sys, fitz
from PIL import Image
pdf, prefix = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 8
zoom = float(sys.argv[4]) if len(sys.argv) > 4 else 0.9
doc = fitz.open(pdf)
imgs = []
for p in doc:
    pix = p.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
    imgs.append(Image.frombytes('RGB', (pix.width, pix.height), pix.samples))
cols = 4 if per >= 8 else per
for s in range(0, len(imgs), per):
    chunk = imgs[s:s + per]
    w, h = chunk[0].size
    rows = (len(chunk) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (w + 10), rows * (h + 10)), (120, 120, 120))
    for i, im in enumerate(chunk):
        sheet.paste(im, ((i % cols) * (w + 10), (i // cols) * (h + 10)))
    sheet.save(f'{prefix}_{s // per + 1:02d}.png')
print(len(imgs), 'pages')
