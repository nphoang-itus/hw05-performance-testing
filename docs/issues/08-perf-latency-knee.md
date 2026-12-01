[Performance] Latency knee at about 2,100 concurrent users and a throughput plateau of 8.1-8.6k req/s; p95 passes 500 ms near 3,000 users

**Environment:** see `docs/analysis/run-summary.md` (Apple M4, 16 GB, macOS, JMeter 5.6.3, SUT and JMeter on the same machine, closed model).

**Observed (Stress, 3 runs):**
- Throughput per 30 s bucket (run-1): 4,448 req/s at 1,203 threads, 7,664 req/s at 2,103 threads, 8,208 req/s at 2,855 threads. The plateau is **8.1-8.6k req/s**, and the knee (p95 above 100 ms) is at about **2,100 threads / 7,700 req/s**.
- p95 first reaches **500 ms** at second 570 / 460 / 570 of the ramp. The whole-run p95 is 169 / 132 / 209 ms and p99 is 1,016 / 298 / 1,127 ms.
- Held at 3,000 threads, throughput falls by about 25% from the plateau.
- Node uses about 1.0-1.4 cores at the plateau (Stress run-3: average 101%, max 140%) and `java` (JMeter) about 1.3-2 cores, so the load generator and the SUT compete for the same CPU.

**Evidence:** `docs/analysis/run-summary.md`, `results/stress/run-*/analysis.txt`, `evidence/screenshots/stress-run3-*.png`, and the Aggregate Report listener (a 620-660 s slice of Stress run-1, so its error column is not the whole-run figure):

![Aggregate Report](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/screenshots/listener-2-aggregate-report-stress.png?raw=true)

**Not established:** whether the SUT or the load generator limits the plateau (the node single event loop is only a hypothesis). Re-measure with JMeter on a separate machine. The Load baseline (100 threads, about 50 req/s, p95 3 ms, 0 errors) uses only about 0.6% of the measured capacity.
