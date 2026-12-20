#!/bin/sh
# Rebuild the whole pre-defence package from the repository data.
#   sh docs/thesis/scripts/make_all.sh            (from the repository root)
# Needs: Python 3 with python-docx, python-pptx, openpyxl, matplotlib, numpy, PyMuPDF, Pillow;
#        Node with @playwright/test (diagram); Microsoft Word and PowerPoint (PDF export).
set -e
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
python scripts/check_sources.py > build/sources.log
python scripts/build_facts.py
node scripts/render.cjs diagram/architecture.html output/architecture.png output/architecture.pdf 2 "$(python -c "import json;print(json.load(open('facts.json',encoding='utf-8'))['meta']['version'])")"
python -c "from PIL import Image; Image.open('output/architecture.png').rotate(90, expand=True).save('build/architecture_rot.png')"
sh scripts/make_thesis.sh
python scripts/build_facts.py   # picks up page counts
python scripts/build_thesis.py
python scripts/build_pptx.py
python scripts/build_docs.py
python scripts/sources_md.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/convert.ps1 output/Kanatbek_Nurdos_Chernovik.docx output/Kanatbek_Nurdos_Prezentatsiya.pptx output/Kanatbek_Nurdos_Pasport.docx output/Kanatbek_Nurdos_Rabochiy_list.docx output/AI_Declaration.docx output/Consent_Form.docx
python scripts/check_numbers.py
python scripts/package.py
