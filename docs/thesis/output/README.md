# AlaTau – pre-defence package (IITU templates)

Formatted after the IITU pre-defence sample package (BirDen), the department presentation template and the «Руководство по разработке дипломного проекта» (OneDrive_1_21.12.2026): report, requirements specification, presentation and worksheet. All numbers come from `facts.json`, computed from `docs/evidence/*.csv`, `docs/SRS.md`, `docs/TRACEABILITY.md`, `docs/TEST_CASES.md` and the repository. Rebuild everything with `sh docs/thesis/scripts/make_all.sh` (Word and PowerPoint are needed for the PDF export).

Of 16 requirements, 13 were met, 2 partially met (R-01 and R-12) and 1 not verified (R-15). 29 of 32 acceptance tests passed. We did not run 3 tests (T-03, T-30 and T-32). Section 6 Г gives 87.25 % readiness (87 % rounded).

| File | Content |
|---|---|
| AlaTau_Diploma_Project_Report_Predefense.docx / .pdf | Diploma project report in the IITU format: two title pages, assignment, writing schedule, abstracts KZ/EN/RU, introduction, 1 Theoretical section, 2 Practical section, conclusion, references, appendices A–G |
| AlaTau — Дипломный проект и спецификация требований.docx / .pdf | Specification in Russian: passport and concept, roles and business processes, business rules, requirements R-01…R-16, NFR, architecture, repository and team |
| AlaTau_presentation_predefence.pptx / .pdf | Presentation in Russian on the department template (Окончательный_Шаблон_презентации_диплома): 16 main + 4 backup slides, speaker notes |
| AlaTau_presentation_predefence_EN.pptx / .pdf | The same presentation in English |
| Speech_Defence.docx / .pdf / .md | Defence speech slide by slide in Russian (~9 min), demo plan and prepared answers to committee questions |
| Speech_Defence_EN.docx / .pdf / .md | The full speech, demo plan and answers in English (~10 min) |
| Рабочий_лист_дипломка_заполнено.docx / .pdf | Worksheet, section 6 items А–Ж, with the project passport in English and Russian |
| Рабочий_лист_распечатать.pdf | Printable passports: English and Russian, one page each |
| Kanatbek_Nurdos_Chernovik / _Prezentatsiya / _Pasport | Copies named as required by section 7 of the guidelines |
| architecture.png / .pdf | System architecture with protocols, boundary and requirement tags |
| evidence/*.xlsx, evidence/*.png | Requirements matrix, test cases, defect log, measurements and charts |
| evidence/sql/ | T-26 and T-31 SQL tests with hosted results; T-31 checked the queue without sending messages |
| AI_Declaration.docx / .pdf, Consent_Form.docx / .pdf | AI declaration (fields for the team), consent form EN/RU |
| Plagiarism_check.md | Instruction for the plagiarism check |
| demo/, Demo_script.md | Videos, APK, screenshots and the 2–3 minute demo script with offline fallback |
| sources_check.md, number_check.md, Self_check.md | Verification of references, number consistency, check against "typical mistakes" |
| facts.json | Single source of numbers |
