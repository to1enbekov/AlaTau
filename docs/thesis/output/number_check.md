# Number consistency check

Every number in the documents was compared with the numbers in facts.json (and references.json for bibliographic data).

| Document | Numbers checked | Unknown |
|---|---:|---:|
| Report.docx | 808 | 0 |
| Presentation.pptx | 141 | 0 |
| Presentation_EN.pptx | 140 | 0 |
| Speech_Defence.md | 170 | 0 |
| Speech_Defence_EN.md | 115 | 0 |
| speech_parts/*.md | 181 | 0 |
| Specification.docx | 119 | 0 |
| Worksheet.docx | 189 | 0 |
| AI_Declaration.docx | 3 | 0 |
| Demo_script.md | 13 | 0 |
| Measurements.xlsx (Summary) | 92 | 0 |

## Key values present in each document

| Value | facts.json | Report | Slides | Specification | Worksheet |
|---|---|---|---|---|---|
| M-1 median | 0.90 | yes | yes | – | yes |
| M-1 p95 | 1.10 | yes | yes | yes | yes |
| polling median | 16.57 | yes | yes | – | yes |
| ratio | 18.4 | yes | yes | – | yes |
| readiness | 87 % | yes | yes | – | yes |
| offline delivered | 30/30 | yes | yes | yes | yes |

## Acceptance and exported files

Evidence revision `99e1af0`, release v1.3.0.

Of 16 requirements, 13 were met, 2 partially met (R-01 and R-12) and 1 not verified (R-15).

29 of 32 acceptance tests passed. We did not run 3 tests (T-03, T-30 and T-32).

The SRS table, status table, traceability matrix and requirement mapping of the report, the Russian specification, the worksheet, the Excel records and the backup slide agree by ID, status and test links.
T-31 passed for R-16 at the notification queue; it sent no real messages.

Report PDF: 75 pages. Presentation PDF (RU and EN, department template): 20 slides each. Printable passports: 2 pages (EN, RU).

## Weighted readiness under section 6 Г

| Section | Weight, % | Completion, % | Contribution, points |
|---|---:|---:|---:|
| Introduction (relevance, aim, objectives, hypothesis) | 5 | 90 | 4.50 |
| Review of sources, analogues, novelty | 15 | 85 | 12.75 |
| Requirements (SRS) and system architecture | 20 | 95 | 19.00 |
| Methodology, platforms, environment, ethics | 10 | 85 | 8.50 |
| Implementation: algorithm, prototype, code | 20 | 95 | 19.00 |
| Verification and results | 20 | 75 | 15.00 |
| Conclusion | 5 | 80 | 4.00 |
| References, appendices, formatting | 5 | 90 | 4.50 |
| **Total** | **100** | | **87.25** |

Sum of weight × completion ÷ 100 = 87.25 %, rounded to 87 %.
