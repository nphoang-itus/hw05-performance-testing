[Performance] `Connection reset` errors under Spike and Stress (0.7-1.2% of requests, 74-82% of them on POST /api/login)

**Environment:** see `docs/analysis/run-summary.md` (Apple M4, 16 GB, macOS, JMeter 5.6.3, SUT and JMeter on the same machine, closed model).

**Observed (JMeter 5.6.3):**

| Run | Load | Errors |
|---|---|---|
| Spike run-1 | 50 baseline + 2,500 burst threads | **6,950** (0.64%), first at ~119 s |
| Spike run-2 | same plan | **229** (0.02%) |
| Stress run-1 / 2 / 3 | 0 to 3,000 threads in 600 s | **26,427 (0.66%) / 49,947 (1.18%) / 37,297 (0.94%)**, first at s 623 / 612 / 589, when the ramp reaches about 3,000 threads |

All errors are `java.net.SocketException` (`Connection reset by peer` 69-96% depending on the run, `Connection reset`, `Broken pipe`). No error carries an HTTP status. On `POST /api/login` the error rate reaches 3.45% / 6.41% / 4.69% (Stress) while the read endpoints stay at 0.06-0.32% (cart/checkout up to 0.42%). Load (100 threads) and Endurance (1,200 threads, 12 min) have 0 errors. After the load drops, the canary (20 threads) recovers at once (p95 3 ms, 0 errors).

**Evidence:** `results/spike/run-*/`, `results/stress/run-*/` (`analysis.txt`, HTML report, raw `.jtl`). View Results Tree on the Spike errors (`SPIKE 01 POST /api/login`, `Connection reset by peer`), and the Stress run-3 console (cumulative error counter 0.07%, 0.19%, 0.41%, 0.58%, 0.94% while 3,000 threads are active; the screenshot is taken at 740 s, after the main flow ended at 720 s, so `htop` already shows node idle):

![View Results Tree](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/screenshots/listener-3-view-results-tree-spike.png?raw=true)
![Stress run-3 at 740 s](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/screenshots/stress-run3-t740s.png?raw=true)

**Not established:** the cause. The hypothesis that errors start when the node RSS passes about 300 MB was contradicted by the repeat runs, and `netstat -s` showed `listen queue overflow` = 0. Not yet tested: the listen backlog (`kern.ipc.somaxconn` is 128 here), event-loop lag, JMeter itself, loopback limits. Spike error counts differ 30x between two runs of the same plan, so more runs are needed.
