#!/bin/sh
# Rebuild the whole pre-defence package (IITU templates) from the repository data.
#   sh docs/thesis/scripts/make_all.sh            (from the repository root)
# Needs: Python 3 with python-docx, python-pptx, openpyxl, matplotlib, numpy, scipy, PyMuPDF, Pillow;
#        Node with @playwright/test (diagram, illustrations); Microsoft Word and PowerPoint (PDF export).
set -e
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
mkdir -p build/art
python scripts/check_sources.py > build/sources.log
python scripts/build_facts.py
node scripts/render.cjs diagram/architecture.html output/architecture.png output/architecture.pdf 2 "$(python -c "import json;print(json.load(open('facts.json',encoding='utf-8'))['meta']['version'])")"
mkdir -p build/charts
node scripts/art.cjs
python scripts/build_diagrams.py
sh scripts/make_thesis.sh
python scripts/build_facts.py   # picks up page counts
python scripts/build_thesis.py
python scripts/build_spec.py
python scripts/build_pptx.py
python scripts/build_speech.py
python scripts/build_parts.py
python scripts/build_worksheet.py
python scripts/build_docs.py
python scripts/sources_md.py
cd output
powershell -NoProfile -ExecutionPolicy Bypass -File ../scripts/convert.ps1 AlaTau_Diploma_Project_Report_Predefense.docx "AlaTau — Дипломный проект и спецификация требований.docx" AlaTau_presentation_predefence.pptx AlaTau_presentation_predefence_EN.pptx Speech_Defence.docx Speech_Defence_EN.docx Рабочий_лист_дипломка_заполнено.docx Рабочий_лист_распечатать.docx AI_Declaration.docx Consent_Form.docx
cd speech_parts && powershell -NoProfile -ExecutionPolicy Bypass -File ../../scripts/convert.ps1 Kanatbek_Nurdos_speech.docx Yeldossuly_Suleimen_speech.docx Tajibayev_Assylbek_speech.docx Tazhgaliyev_Tair_speech.docx && cd ..
cd ..
python scripts/check_numbers.py
python scripts/package.py
