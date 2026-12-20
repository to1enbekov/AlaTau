# Number consistency check

Numeric tokens were checked against facts.json and references.json after excluding identifiers, dates, source listings and common notation. Separate checks below compare the actual statuses and test links.

| Document | Numbers checked | Unknown |
|---|---:|---:|
| Chernovik.docx | 766 | 0 |
| Prezentatsiya.pptx | 222 | 0 |
| Pasport.docx | 47 | 0 |
| Rabochiy_list.docx | 70 | 0 |
| AI_Declaration.docx | 3 | 0 |
| Demo_script.md | 13 | 0 |
| Measurements.xlsx (Summary) | 92 | 0 |

## Key values present in each document

| Value | facts.json | Draft | Slides | Passport | Worksheet |
|---|---|---|---|---|---|
| M-1 median | 0.90 | yes | yes | yes | yes |
| M-1 p95 | 1.10 | yes | yes | yes | – |
| polling median | 16.57 | yes | yes | yes | yes |
| ratio | 18.4 | yes | yes | yes | – |
| readiness | 87 % | yes | yes | yes | yes |
| offline delivered | 30/30 | yes | yes | yes | yes |

## Acceptance and exported files

Evidence revision `60a38c9`, release v1.3.0. Checked against the stored test outcomes.

Of 16 requirements, 13 were met, 2 partially met (R-01 and R-12) and 1 not verified (R-15).

29 of 32 acceptance tests passed. We did not run 3 tests (T-03, T-30 and T-32).

The SRS, component mappings, status table, traceability matrix, worksheet, Excel records and backup slides agree by ID.
T-31 passed for R-16 at the notification queue. The SQL test covered both thresholds, retries and return cancellation. It sent no real messages.

Draft PDF, 69 pages. Chapter 5 covers pages 39–48. The passport fits on one page.
The presentation PDF has 16 slides. Checks cover slides 4, 5, 7, 8, 10 and the status tables on 11–12.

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
