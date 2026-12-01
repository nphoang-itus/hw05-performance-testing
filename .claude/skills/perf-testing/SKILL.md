---
name: perf-testing
description: Design, run and analyse JMeter performance tests (Load, Stress, Spike, Endurance) for a backend endpoint group, generating test plans from a JSON spec, running them with resource monitoring, analysing the raw .jtl with anti-misreading rules, gating regressions and logging AI use for audit. Use when asked to performance-test, load-test, stress-test or spike-test an API, to analyse JMeter results, or to reuse this workflow on another endpoint.
---

# perf-testing

Workflow for HW05 (HCMUS Software Testing), tool = JMeter 5.x. Scripts live in `scripts/` of the project root; this folder holds the method, the rules and the JSON templates.

## Inputs you need first
- The SUT source (read it; never trust a description of its internals) and how to restart it so state resets.
- The endpoint group to test: **read-heavy** (list/search/detail), **auth-heavy** (login, lockout) or **transactional** (cart, checkout). A full workflow may span all three.
- Student id and date for file names: `{StudentID}_{Load|Stress|Spike|Endurance}_{YYYYMMDD}.jmx`.

## Steps

1. **Analyse the endpoints.** Read the route code. Note each trap: lockout rules, status codes that lie (200 with `{}` for unknown ids), unvalidated input, in-memory state, what a restart resets. Write findings to a doc, not just chat.
2. **Describe the group** in a JSON spec. Copy `templates/read-heavy.json` (no auth) or `templates/eshop-full-workflow.json` (auth + read + transactional) and edit. Schema below.
3. **Seed data and CSVs from the real server state** (ids, names, prices read back after seeding, not the values you meant to send). `scripts/seed_data.py` is the EShop example; keep one row per virtual user where state matters.
4. **Generate the plans**
   ```
   python3 scripts/gen_jmx.py --spec <spec.json> --out <dir> [--student ID --date YYYYMMDD]
   ```
   Every tunable (threads, ramp, duration, think time, host, port, datadir) is a `-J` property with the design default. Use a different listener per plan (Summary Report, Aggregate Report, View Results Tree).
5. **Run with evidence**
   ```
   bash scripts/run-test.sh <plan.jmx> <out-dir> -Jdatadir=<abs path to data> [-Jthreads=.. -Jramp=.. -Jduration=..]
   ```
   It restarts the backend (resets lockout/DB), records CPU/RSS (`resources.csv`), runs JMeter CLI with `-e -o report` and writes `results.jtl`. Never reuse an output dir. Repeat at least 3 times before drawing conclusions.
6. **Analyse the raw `.jtl`** with `python3 scripts/analyze_jtl.py <run-dir>` and apply `reference/analysis-rules.md`. For regression checks use `python3 scripts/perf_gate.py <baseline-dir> <candidate-dir> [<candidate-dir> ...]`; with several candidate runs the gate uses the median p95 and error rate per label, and fails if a baseline label is missing from the candidate (a crashed or empty run must not pass).
7. **Log AI use:** `python3 scripts/ailog.py`, then add one row per turn to the audit table (prompt, output summary, verdict VALID/INVALID/INCOMPLETE/PENDING, reasoning, student fix) and refresh the statistics. Never invent a verdict about the student's review.

## Spec schema (`templates/*.json`)
| Key | Meaning |
|---|---|
| `tag` | Suffix in file/plan names (`""` for none) |
| `datasets` | CSV files in `data/`: `{"file","vars"}` (comma-separated variable names) |
| `lockout` | `true` adds the 5-thread lockout probe (needs `lockout.csv`); `false` for groups without auth |
| `guard_after` | `N` wraps steps after the first N in an If Controller on the last sample's success (e.g. after login); `null` for none |
| `steps[]` | `label`, `method`, `path`, optional `body`, `auth` (adds `Bearer ${token}`), `assertions[]` (`code`, `json`, `body`), `extract[]` (JSON path to a variable) |
| `comments` | Plan comment per type (`Load`, `Stress`, `Spike`, `Endurance`) |

## Hard rules
- Never fabricate results, `.jtl`, screenshots or bugs. Everything comes from a real run.
- Do not modify the SUT.
- Assert on content, not only on status (an unknown id returned 200).
- Restart the backend between runs that touch lockout or accumulate state, and document it.
- Raw `.jtl` over 100 MB: commit `.jtl.gz`.
- The student's own voice (video narration, AI critique, self-grade) is not yours to write as final.
