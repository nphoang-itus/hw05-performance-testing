# Analysis rules (from the HW05 misinterpretation hunt, `docs/analysis/task2-ai-analysis.md`)

Each rule exists because an AI (or the author) misread real data in this project. Apply them every time.

| # | Rule | Why (the mistake it prevents) | Check |
|---|---|---|---|
| 1 | Compute percentiles from the raw `elapsed` column, never from the HTML report table | The report said Stress p95 = 1,000 ms; exact value was 169 ms (median 44 vs 20; Endurance p99 2 vs 9). Means matched, so it looked right | Sort `elapsed`, take the index; compare with `statistics.json` and flag any gap |
| 2 | Read the series over time (30 s buckets), not only totals | A whole-run average of 4.9k req/s hid a plateau of 8.1-8.6k req/s and a knee at ~2,100 threads | `analyze_jtl.py` "over time" table; find where req/s stops growing while threads keep growing |
| 3 | Check **when** a probe/canary ran | The canary ran at 721-810 s, after the load ended, so "canary stayed at 1 ms" said nothing about the overload | Compare `timeStamp` of canary vs main-flow samples |
| 4 | Classify errors by type | 6,950/6,950 Spike errors were `java.net.SocketException` (connection reset), not HTTP 5xx | Count `responseCode`/`responseMessage` of failed rows |
| 5 | One run proves nothing | Spike errors were 6,950 in run 1 and 229 in run 2 | Repeat >= 3 times; report the range |
| 6 | Every cause hypothesis needs a test that could prove it wrong | "Backlog overflow" / "queueing, not SQL" were stated with 80-85% confidence without any test | Write the test next to the hypothesis; label untested ones as untested |
| 7 | Read the SUT code before believing an implementation claim | AI invented bcrypt, stock updates and a `cart_items` table; the SUT compares plaintext and keeps carts in RAM | `grep` the route; quote the line |
| 8 | Do not infer memory behaviour from latency | Latency was flat while RSS rose 149 -> 193 MB | Look at `resources.csv` `node_ps_rss_mb` |
| 9 | Measure your own monitor | The first CPU monitor read 35-50% low under load | Calibrate against `ps -o time` deltas before quoting CPU |
| 10 | Treat suggested optimisations as hypotheses | Several were hallucinated (no hashing, no stock) or already on (keep-alive) | Classify each: feasible / feasible with conditions / hallucinated, with the code or config line as evidence |

## Reporting
- Quote the window used (`--from/--to`) and the run count.
- A Load run is PASS/FAIL against the SLO; Stress/Spike/Endurance are descriptive (knee, recovery, drift).
- State what is unverified.
