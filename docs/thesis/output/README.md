# AlaTau – pre-defence package

All numbers come from `facts.json`, which is computed from `docs/evidence/*.csv`, the repository and `references.json`. Rebuild everything with `sh docs/thesis/scripts/make_all.sh` (Word and PowerPoint are needed for the PDF export).

| File | Content |
|---|---|
| Kanatbek_Nurdos_Chernovik.docx / .pdf | Diploma draft, GOST 7.32, English; abstracts EN/RU/KZ, chapters 1–5, conclusion, references, appendices A–G |
| Kanatbek_Nurdos_Prezentatsiya.pptx / .pdf | 10 slides (structure of section 6 Б) + 6 backup slides, speaker notes |
| Kanatbek_Nurdos_Pasport.docx / .pdf | Project passport, one A4 page (section 5) |
| Kanatbek_Nurdos_Rabochiy_list.docx / .pdf | Worksheet, section 6 items А–Ж |
| architecture.png / .pdf | System architecture (Figure 2.1, slide 5) |
| evidence/Requirements_matrix.xlsx | R-01…R-15 with component, tests, measurement, result, status |
| evidence/Test_cases.xlsx | T-01…T-30 |
| evidence/Defect_log.xlsx | D-01…D-21 |
| evidence/Measurements.xlsx, evidence/*.png | Summary (median, p95, min, max, CI), raw data of every series, charts |
| AI_Declaration.docx / .pdf | Declaration on the use of AI tools (fields for the team) |
| Consent_Form.docx / .pdf | Consent of a field-test participant, EN and RU |
| Plagiarism_check.md | Instruction for the plagiarism check and place for the report |
| demo/ | demo.mp4, crowdsourcing-live.mp4, AlaTau.apk (+ SHA256SUMS.txt), screenshots (EN) |
| Demo_script.md | 2–3 minute live demonstration and offline fallback |
| sources_check.md | Verification of all references |
| number_check.md | Proof that numbers in all documents match facts.json |
| Self_check.md | Check against section 9 "Typical mistakes" |
| facts.json | Single source of numbers |
