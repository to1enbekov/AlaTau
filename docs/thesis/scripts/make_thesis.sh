#!/bin/sh
# Two-pass build: DOCX -> PDF (Word) -> counts -> DOCX -> PDF
set -e
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
python scripts/build_thesis.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/convert.ps1 output/AlaTau_Diploma_Project_Report_Predefense.docx
python - <<'PY'
import json, fitz
n = json.load(open('build/thesis_numbers.json'))
pages = fitz.open('output/AlaTau_Diploma_Project_Report_Predefense.pdf').page_count
json.dump({'pages': pages, 'figures': len(n['fig']), 'tables': len(n['tab'])}, open('build/counts.json', 'w'))
print('counts', pages, len(n['fig']), len(n['tab']))
PY
python scripts/build_thesis.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/convert.ps1 output/AlaTau_Diploma_Project_Report_Predefense.docx
