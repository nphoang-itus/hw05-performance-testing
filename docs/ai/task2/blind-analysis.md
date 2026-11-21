# Performance Analysis: Node/Express + SQLite E-shop (single laptop)

Source: JMeter statistics.json for Load, Stress, Spike, Endurance. pct1/2/3 = p90/p95/p99 (ms). Workflow: login -> search -> detail -> search -> detail -> cart -> checkout. The first request per workflow is login, and the 7 workflow requests per iteration have equal counts, so iterations/s = throughput / ~7.

## 1. Per-scenario findings

### Load (100 threads, 60 s ramp, 360 s, think 1-3 s)
- Latency: Total mean 1.2 ms, median 1 ms, p90/p95/p99 = 2/3/5 ms, max 265 ms. The slowest endpoint is checkout (mean 1.9 ms, p99 8 ms), then login (p99 6 ms). Search and detail have p99 of 4-5 ms.
- Errors: 0 of 16,425 samples (0.00%). All 4 lockout probes returned the expected status.
- Throughput: 45.9 req/s total, which is about 6.6 workflow iterations/s. This is think-time bound, not capacity bound.
- Saturation: none. The server is essentially idle. Max values of 130-265 ms are isolated outliers (p99 is under 10 ms), probably GC or a first-request warm-up.
- Conclusion: this is the healthy baseline. Every request costs about 1 ms of server time.

### Stress (ramp to 3000 threads over 600 s, hold to 720 s, think 0.1-0.4 s)
- Throughput: 4,912 req/s averaged over the whole run, with about 785 iterations/s per step. Nearly 4M samples.
- Latency: Total mean 62 ms, median 44 ms, p90/p95/p99 = 680/1000/1049 ms, max 6.4 s. The per-step latencies are very uniform at about 65-73 ms mean, p95 about 1.04-1.19 s and p99 about 1.5 s. Cart is the exception (mean 26 ms, p95 485 ms, p99 783 ms), which suggests it is cheaper (an in-memory or single-row write).
- Errors: 26,427 of 3.98M (0.66%). Login is worst at 3.45% (20,244 errors), and every other step is 0.06-0.27%. The login rate is 13-50 times higher than the other steps, so it is a separate failure mode.
- Canary requests (a low-rate probe, about 1.5 req/s): mean about 1 ms, max 4 ms, 0 errors, throughout the run. This is the key observation. The server itself was not slow, because requests that the server actually handled stayed at about 1 ms. The 60-70 ms means and 1 s p95 are queueing delay somewhere before the handler. Likely places are the TCP accept backlog, the Node event loop, or the load generator. The canaries bypass this queue, so they probably run in a separate group or have a different connection setup.
- Saturation and knee: the average rate was about 4.9k req/s. The throughput limit is about 4.9-5k req/s (about 785 iterations/s), and the knee is when the offered load reaches that rate. With 0.25 s mean think time, 3000 threads offer far more than the server can handle, so the system is closed-loop saturated. Concurrency is above Little's-law demand: 785 iter/s x about 7 steps x about 62 ms is about 340 requests in flight, but 3000 threads are offered. The remainder wait in the client or the OS queue. The ramp is linear, so the knee is at roughly 4.9k/(3000/600 s) which corresponds to around 1000 threads or fewer (consistent with Endurance below, where 1200 threads gives 4,542 req/s with no errors). My estimate is that the knee is at about 1,200-1,500 threads.

### Spike (50 baseline + 2,500-thread burst at t=60 s, ramp 10 s, 130 s)
- The baseline group (50 threads, unprefixed names) shows the damage to ordinary users: login p99 145 ms, mean 18 ms, median 1-3 ms, max 1.77 s, and error rates of 0.2-0.6%. A 1 ms median with a 55-85 ms p90/p95 means most baseline requests were fine, but about 5-10% were hit during the spike.
- The burst group (SPIKE-prefixed) shows mean 40-42 ms, median 26-27 ms, p90/p95/p99 = 60/75/110 ms, max 1.84 s. Login p99 is 217 ms.
- Errors: 6,950 of 1.08M (0.64%). SPIKE login has the highest rate at 2.09% (3,294). Other steps are 0.17-0.52%.
- Throughput: burst group about 1,180 req/s per step (the whole run is 3,299 req/s total, roughly 7 x 1,180 = 8.3k req/s during the burst plateau, averaged lower by the ramp and the idle time).
- Recovery: the maximum is similar across all endpoints (1.8 s), which indicates a single stall (a connection storm at burst onset) rather than sustained degradation. Baseline users recovered after the burst, with a median of 1 ms.
- Conclusion: the server absorbs a 50x spike with 0.64% errors and a p99 of 165 ms overall. A spike is handled much better than Stress (p99 165 ms vs 1049 ms) because the burst is short and the offered load only briefly exceeds capacity.

### Endurance (1,200 threads, 60 s ramp, 780 s, think 0.1-0.4 s)
- 3.54M samples, 0 errors (0.00%), mean 1.9 ms, median 1 ms, p90/p95/p99 = 2/2/2 ms, max 806 ms.
- Throughput: a steady 4,542 req/s (about 649 iterations/s per step). Per-step means are 0.8-2.4 ms. Checkout (2.4 ms) and login (2.1 ms) are the heaviest, and cart is the lightest (0.8 ms).
- No latency growth across the run: all steps have identical mean and p99, so there is no sign of a memory leak, table growth effect or connection leak within 13 minutes. (Only aggregate numbers are provided, so I cannot see a time series. The flat p99 of 2 ms across 3.5M samples makes a significant drift very unlikely.)
- The max of about 800 ms appears on every endpoint at nearly the same value (797-806 ms). This is one pause that hit every in-flight request, such as a stop-the-world GC, a SQLite checkpoint or fsync, or a laptop power event. It happened once or very few times.
- Saturation: none. 4.5k req/s at 2 ms p99 shows the server has headroom at 1,200 threads.

### Cross-scenario summary

| Scenario | Threads | Req/s | p95 (ms) | p99 (ms) | Error % |
|---|---|---|---|---|---|
| Load | 100 | 46 | 3 | 5 | 0.00 |
| Endurance | 1,200 | 4,542 | 2 | 2 | 0.00 |
| Spike | 50+2,500 | 3,299 (avg) | 82 | 165 | 0.64 |
| Stress | 3,000 | 4,912 (avg) | 1,000 | 1,049 | 0.66 |

The key comparison is Endurance (1,200 threads, 4.5k req/s, 2 ms p99, 0 errors) against Stress (3,000 threads, 4.9k req/s, 1 s p99, 0.66% errors). Throughput barely rose (+8%) while p99 rose 500x. This is the classic saturation signature: beyond about 1,200-1,500 threads the extra users add only queueing delay and errors, not throughput. The capacity ceiling is about 4.5-5k req/s on this machine. A single Node process is the most likely cap, since it is single-threaded.

## 2. Proposed SLOs

### Set A: Load (normal expected traffic, about 100 concurrent users)
Measured: p95 3 ms, p99 5 ms, 0% errors, 46 req/s.
| Metric | Threshold | Basis |
|---|---|---|
| p95 latency | <= 50 ms (per endpoint) | 15x headroom over measured 3 ms, and well under human perception |
| p99 latency | <= 100 ms (per endpoint) | 20x over measured 5 ms; absorbs outliers of 130-265 ms in max only |
| Error rate | <= 0.1% (target 0%) | Measured 0 over 16k samples |
| Throughput | >= 40 req/s (the think-time-limited rate, 45.9 measured) | Anything lower means requests are blocking, since this load is client-paced |
| Max latency | <= 1 s | Measured 265 ms |

### Set B: Stress / Spike / Endurance (degraded-but-acceptable under overload)
Measured: Endurance p95/p99 2/2 ms at 0% errors; Spike p95 82 ms, p99 165 ms, 0.64% errors; Stress p95 1,000 ms, p99 1,049 ms, 0.66% errors.
| Metric | Endurance (sustained, 1,200 threads) | Spike / Stress (overload) |
|---|---|---|
| p95 latency | <= 20 ms | Spike <= 200 ms; Stress <= 1,500 ms |
| p99 latency | <= 50 ms | Spike <= 500 ms; Stress <= 2,500 ms |
| Error rate | <= 0.1% | <= 1.0% overall; login <= 2.5% (Stress login currently fails the 2.5% line at 3.45%, so Stress needs login fixing) |
| Throughput | >= 4,000 req/s (measured 4,542) | Stress >= 4,000 req/s; Spike >= 3,000 req/s average |
| Recovery | n/a | Baseline users' p95 back under 10 ms within 30 s after the burst |

Current status against these: Endurance passes. Spike passes on latency and error rate. Stress passes on overall error rate (0.66%) and latency, but fails on login error rate (3.45%). I also recommend a hard fail rule: any non-HTTP-5xx socket error (connection reset/refused) counts toward the error budget, because the errors seen are most likely of this type (see hypothesis H1).

## 3. Root-cause hypotheses

| # | Observation | Hypothesis | Confidence |
|---|---|---|---|
| H1 | Stress/Spike errors are 0.2-3.4%, with max latencies of 5-6 s (Stress) and 1.8 s (Spike), and canaries show 0 errors | Errors are connection-level failures (timeouts, resets, `ECONNRESET`, or accept-backlog overflow / SYN drops) caused by too many simultaneous connections. They are not application bugs, since the same code returns 0 errors at 1,200 threads. Max latencies of about 1 s, 3 s and 5-6 s are typical TCP SYN retransmit timers (1 s, 3 s, 7 s), which strongly supports this. | High (85%) |
| H2 | Login has 3-17x the error rate of other steps in Stress (3.45% vs 0.06-0.27%) and Spike (2.09% vs 0.17-0.52%) | Login is the first request of each iteration and is the step that opens a new TCP connection (no keep-alive reuse after a thread restarts), so it takes the connection setup failures. A second contributor is login CPU cost: password hashing (bcrypt/scrypt/pbkdf2 if used) blocks the event loop, and login is also the heaviest write path (lockout counters, token/session creation). Login errors may also include 429/423 lockout or rate-limit responses under hot-account contention from reused test users. | Medium-high (65%) for connection setup and CPU; Medium (40%) for lockout/rate-limit contributing |
| H3 | Stress latency about 65 ms mean / 1 s p95 while canaries at the same time see 1 ms | The latency is queueing before the handler: the single Node event loop (or the backlog) is saturated at about 4.9k req/s. Requests wait in line, so latency is roughly (in-flight requests) / (service rate). It is not slow SQL. If SQL were slow, the canaries would be slow too. | High (80%) |
| H4 | Throughput plateaus at about 4.5-4.9k req/s regardless of 1,200 vs 3,000 threads | CPU-bound ceiling from a single Node process (one core) running JSON parsing, routing and synchronous `better-sqlite3`-style calls (or sqlite3 callbacks). The laptop has more cores sitting idle. Load generator JMeter on the same machine also competes for CPU, which lowers the ceiling and inflates the latency. | High (75%) for single-process CPU bound; Medium (55%) for JMeter co-location as a material factor |
| H5 | Spike has a uniform 1.8 s max across all endpoints | One stall at burst onset: 2,500 new connections arriving in a 10 s ramp overflow the listen backlog and hit SYN retransmit, plus Node connection-handling and possibly a GC pause. | Medium-high (65%) |
| H6 | Endurance has an ~800 ms max on all endpoints at nearly identical values | One global pause: SQLite WAL checkpoint/fsync, a major GC, or an OS/laptop event (thermal, sleep, background process). Because it affects everything at once and p99 stays at 2 ms, it is a rare event. | Medium (55%); GC vs fsync cannot be separated from this data |
| H7 | Load max 130-265 ms vs p99 under 10 ms | Warm-up (JIT, prepared statement cache, first connections) at test start. | Medium (60%) |
| H8 | Checkout is the heaviest step in Load/Endurance (mean 1.9-2.4 ms vs 0.8-1.1 ms for others) | It is a multi-statement write transaction (read cart, decrement stock, insert order), and SQLite serialises writers with a journal fsync. Under Stress it is among the slowest (p95 1.1 s, with cart much faster), which fits the write lock plus queueing. | Medium-high (70%) |
| H9 | No latency growth in 13 minutes of Endurance | There is no leak or unbounded table growth at this duration. Note: this was only checked for 13 minutes, and orders/cart tables grow by about 650/s x 13 min, so a longer run is still needed to rule out index or file growth effects. | Medium (60%) |

## 4. Optimisation proposals

1. **Run Node in cluster mode (one worker per core, e.g. `cluster` or PM2 `-i max`).** The ceiling is single-core CPU (H3/H4). Expected: throughput 3-5x (to about 12-20k req/s on a 4-8 core laptop, until JMeter and SQLite become the limit), and Stress p95 from 1 s to under 100 ms at the same load. SQLite must be in WAL mode first (item 2) so workers can read concurrently.
2. **Enable SQLite WAL mode with `synchronous=NORMAL` and a `busy_timeout` (e.g. 5000 ms).** `PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;`. Expected: readers no longer block on writers, write latency (checkout, cart, login lockout updates) falls 2-10x because fsync is paid at checkpoint time, and the occasional ~800 ms pause (H6) shrinks. It also removes `SQLITE_BUSY` errors in multi-process mode.
3. **Increase the listen backlog and OS limits.** `server.listen(port, {backlog: 4096})`, raise `kern.ipc.somaxconn` (macOS) / `net.core.somaxconn` and `ulimit -n`, and lower SYN retries. Expected: removes most of the connection-level errors (H1), which should cut Stress error rate from 0.66% to under 0.1% and Spike login errors from 2.1% to under 0.5%, and remove the 1 s / 3 s / 6 s latency tails.
4. **Enable HTTP keep-alive on server and client.** Set `server.keepAliveTimeout` above the client's idle time (e.g. 65 s), and set JMeter's "Use KeepAlive" and HTTP client reuse. Expected: removes one TCP handshake per request, so about 10-30% less CPU per request, a lower accept rate, and fewer login connection failures (H2).
5. **Move password hashing off the event loop, or lower its cost.** Use async `bcrypt.hash/compare` (libuv thread pool, `UV_THREADPOOL_SIZE=8`), or a lower work factor for the test environment, and keep the lockout counter in memory with a periodic flush. Expected: login mean falls from the highest of all steps toward the cart level, login error rate in Stress from 3.45% to near the other steps (0.2%), and event loop stalls disappear.
6. **Add DB indexes and use prepared statements.** Index `products(id)` (primary key), `products(name)` or use FTS5 for `search=` (a `LIKE '%x%'` scan will not use a normal index, so FTS5 or a prefix `LIKE 'x%'` with a COLLATE NOCASE index is needed), `users(email)` unique, `cart_items(user_id)` and `orders(user_id)`. Prepare each statement once at startup. Expected: search latency stays flat as the catalogue grows (today it is 1 ms on a tiny dataset, so the gain is mostly protective: 10-100x on a 100k-row table); about 10-20% CPU saving from prepared statement reuse.
7. **Cache read endpoints in memory.** An LRU or TTL cache (5-30 s) for `GET /api/products?search=` and `GET /api/products/:id`, with invalidation on stock change, plus `ETag`/`Cache-Control` headers. The workflow does 4 of 7 requests as reads. Expected: read CPU per request down 50-90%, giving 25-40% more total throughput and removing reads from the SQLite contention path.
8. **Batch and shorten the checkout transaction.** Wrap checkout in a single `BEGIN IMMEDIATE` transaction with the minimum statements, use `INSERT ... SELECT` and a single `UPDATE products SET stock = stock - ?` per line, and make cart writes use `INSERT OR REPLACE`. Expected: checkout p95 under load drops 30-50% (H8), and lock hold time falls, so write contention does not bound clustered throughput.
9. **Add backpressure and load shedding (admission control).** Cap in-flight requests (e.g. 500-1,000), return fast `503 + Retry-After` beyond that, and add a rate limit on login per IP. Expected: Stress p99 stays under about 300 ms for admitted requests instead of 1-2.5 s, and failures become fast and explicit instead of 3-6 s timeouts. It also gives a clean knee: errors become a controlled few percent rather than random.
10. **Fix the test rig and add observability.** Run JMeter on a separate machine or in non-GUI mode with at least 2 GB of heap, `jmeter.save.saveservice` minimised, and add server metrics (event loop lag via `perf_hooks.monitorEventLoopDelay`, RSS, SQLite busy count, active handles). Expected: removes the load generator as a hidden bottleneck (H4), which may raise the measured ceiling by 20-40%, and turns the hypotheses H1-H6 in section 3 into measured facts. Also run Endurance for at least 60 minutes with time-series output to verify H9.

### Priority order for a manager
1. Quick wins that take under a day: items 2 (WAL), 3 (backlog and limits), 4 (keep-alive). Together they should bring Stress errors under 0.1% with no code changes beyond configuration.
2. Capacity: item 1 (cluster) is the single largest throughput gain.
3. Resilience: items 9 and 5 so overload degrades predictably and login stops being the weak point.
4. Scale protection: items 6, 7, 8 matter as data grows, because the current 1 ms latencies reflect a tiny dataset.

### Bottom line
The system is healthy at design load (p99 5 ms, 0 errors) and at 1,200 sustained users (p99 2 ms, 0 errors, 4.5k req/s, stable for 13 minutes). Its ceiling is about 4.5-5k req/s. Beyond about 1,200-1,500 concurrent users, more load only adds queueing: at 3,000 users the p95 is 1 s and 0.66% of requests fail (login 3.4%), for no throughput gain. Errors are most likely connection-level failures and not application defects.
