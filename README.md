# HW05 – Performance Testing (HW05-AI)

- **Student ID:** `23120264` | **Name:** Nguyễn Phúc Hoàng | **Class:** CQ2023/3
- **SUT:** EShop – https://github.com/ttbhanh/eshop-sut (local copy: `../eshop-sut-fithcmus`), backend API on `:3000`
- **Tools:** Apache JMeter, AI: Claude Code (claude-sonnet-5-5), resource monitor: Activity Monitor / htop
- **GitHub repo (public):** https://github.com/nphoang-itus/hw05-performance-testing
- **Demo video (unlisted YouTube):** https://youtu.be/pHvcusCc0Z8
- **Skill demo video (unlisted YouTube):** https://youtu.be/Ol-nkiwkq5A

## Workflow under test (endpoint option A)
`POST /api/login` (auth-heavy) → `GET /api/products?search=` and `GET /api/products/:id` (read-heavy) → `POST /api/cart` and `POST /api/checkout` (transactional). See `docs/endpoint-proposal.md`.

## Layout
| Path | Content |
|---|---|
| `testplans/` | `23120264_{Load,Stress,Spike}_<YYYYMMDD>.jmx` |
| `data/` | CSV inputs (credentials, products, order payloads) |
| `results/<scenario>/` | raw `.jtl` + HTML report folder (load, stress, spike, endurance) |
| `evidence/` | resource-monitor screenshots, hardware report |
| `docs/` | report, AI analysis, AI critique, AI audit report, bug report, CI proposal |
| `scripts/` | SUT start/reset, prompt log, PDF, commit log, zip |
| `.claude/skills/perf-testing/` | Agent Skill |

## Test summary
| Metric | Value |
|---|---|
| Scenarios run | Load (3 runs), Stress (3), Spike (2), Endurance (2, 12 min) + a lockout probe inside every run; plus 2 exploratory Stress probes. Plans: `testplans/23120264_{Load,Stress,Spike,Endurance}_20261120.jmx`. Raw `.jtl` and HTML reports in `results/` (files over 100 MB stored as `.jtl.gz`) |
| Endpoint groups covered | auth-heavy (`POST /api/login`), read-heavy (`GET /api/products?search=`, `GET /api/products/:id`), transactional (`POST /api/cart`, `POST /api/checkout`), all in one 7-request workflow |
| Key results | Load: 49.5 req/s, p95 3 ms, 0 errors (PASS). Stress: knee about 2,100 threads, plateau 8.1-8.6k req/s, 0.66-1.18% `Connection reset` errors from about 3,000 threads. Spike: 6,950 and 229 errors in two runs of the same plan, baseline recovers at once |
| Endurance threshold | max stable about 7,700 req/s (Stress knee); 12 min at 1,200 threads = 4,730 req/s (about 61% of it): 0 errors, p95 2 ms, node RSS 149 -> 193 MB (not monotonic, not enough to call a leak) |
| Data availability | Raw `.jtl` of run-1 of every scenario is in `results/` (`.jtl.gz` when over 100 MB). Repeat runs (run-2, run-3) keep `analysis.txt`, `resources.csv` and the HTML report in git; their raw `.jtl` stayed local, so those numbers can be checked from `analysis.txt` and `report/statistics.json` |
| Bugs / performance issues | 6 functional bugs (2 of them security) + 2 performance issues, created as GitHub Issues [#1-#8](https://github.com/nphoang-itus/hw05-performance-testing/issues); bodies in `docs/issues/`, repro screenshots in `evidence/issues/`, GitHub page screenshots in `evidence/github-issues/`, details in report section 6 |
| AI work | Task 2 (9 misinterpretations with correct values from the `.jtl`): `docs/analysis/task2-ai-analysis.md`; Task 3: `docs/ci-proposal.md`; Agent Skill: `.claude/skills/perf-testing/`; audit: `docs/ai-audit-report.md` |
| Videos | Test demo https://youtu.be/pHvcusCc0Z8, skill demo https://youtu.be/Ol-nkiwkq5A |

## Self-assessment
Self-assessed total: **90 / 100** (set by the student; it is also the number in the zip name `23120264_HW05_AI_Performance_090.zip`). The split per criterion below sums to 90 and is a proposal for the student to adjust.

| No. | Criteria | Grade | Self-Assessed Grade |
|---|---|---|---|
| 1 | Task 1 – Load testing | 30 | 27 |
| 2 | Task 1 – Stress testing | 20 | 18 |
| 3 | Task 1 – Spike testing | 20 | 18 |
| 4 | Task 2 – AI analysis + misinterpretation hunt (correct values from raw logs) | 10 | 9 |
| 5 | Task 3 – Continuous Performance Testing proposal (G9.6) | 10 | 9 |
| 6 | Agent Skills | 10 | 9 |
| | **Total** | **100** | **90** |

## Submission package (zip under 20 MB)
The zip holds the reports, the plans, the data, the scripts, the Agent Skill, the HTML reports and analysis of the runs, the screenshots and the documents listed in the assignment. Because of the 20 MB limit it does **not** contain the large raw files; they are in the public repository: `results/spike/run-1/results.jtl.gz` (12 MB), `results/stress/run-1/results.jtl.gz` (42 MB), `results/endurance/run-1/results.jtl.gz` (35 MB) at https://github.com/nphoang-itus/hw05-performance-testing. In the zip: the full raw `results/load/run-1/results.jtl`, the Spike error rows (`results/spike/run-1-errors.jtl`), and for every scenario the HTML report (`report/`), `analysis.txt` and `resources.csv`. The original full-size screenshots are also only in the repository (`evidence/screenshots/`); the zip has resized copies in `docs/figures/`.
