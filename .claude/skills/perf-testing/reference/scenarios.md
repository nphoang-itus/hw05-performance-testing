# Scenario guide (defaults used in HW05; see `docs/test-design.md` for the reasoning)

| Scenario | Question it answers | Shape | Default parameters | Verdict |
|---|---|---|---|---|
| Load | Does the system meet its SLO at expected traffic? | Constant users after a ramp | 100 threads, ramp 60 s, 360 s, think 1-3 s | PASS/FAIL vs SLO (p95 < 500 ms per label, error < 1%) |
| Stress | Where does it break and does it recover? | Ramp past capacity, then a canary after the load ends | up to 3,000 threads, ramp 600 s, hold to 720 s, think 0.1-0.4 s | Descriptive: knee, plateau, error type, canary recovery |
| Spike | How does it behave on a sudden burst? | Small baseline + short burst | 50 baseline + 2,500 burst at t = 60 s, ramp 10 s | Descriptive: errors during burst, baseline damage, recovery |
| Endurance | Does it drift over time? | Steady load ~70% of the knee | 1,200 threads, ramp 60 s, 780 s | 0 errors, flat latency, memory trend |

Choosing numbers:
- Find the knee first with a short probe (ramp until p95 leaves the floor), then set Endurance near 70% of it and Spike/Stress above it.
- Think time sets the offered rate: req/s ~ threads / (response + think) (closed model). With tiny think time, threads queue at the client and the plan measures the server's ceiling, not users.
- Scheduler on means `duration` must be > 0.
- JMeter waits for every thread group, including ones still in their start delay.

Plan hygiene:
- One listener type per plan (Summary Report, Aggregate Report, View Results Tree).
- CSV data for credentials, ids and payloads; no hard-coded values.
- Lockout rules decide how many accounts you need: a wrong login can lock an account for the rest of the run.
