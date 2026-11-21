#!/usr/bin/env python3
"""Summarise one run directory (results.jtl + resources.csv) per docs/test-design.md D7/D11.

  python3 scripts/analyze_jtl.py <run-dir> [--from SEC --to SEC] [--bucket 30]

Main-flow stats exclude LOCKOUT/CANARY/SPIKE labels; --from/--to select the steady window
(seconds since first sample). Prints whole-run and window tables, per-label p95, SLO verdict, resources.
"""
import argparse, collections, csv, os

SLO_P95, SLO_ERR, SLO_CPU, SLO_RSS = 500, 1.0, 80.0, 300.0


def pct(a, p):
    a = sorted(a)
    return a[min(len(a) - 1, int(len(a) * p / 100))] if a else float("nan")


def stats(rows):
    e = [int(r["elapsed"]) for r in rows]
    err = sum(r["success"] != "true" for r in rows)
    return dict(n=len(rows), err=err, errp=100 * err / max(1, len(rows)), p50=pct(e, 50), p95=pct(e, 95),
                p99=pct(e, 99), mx=max(e) if e else 0, avg=sum(e) / max(1, len(e)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("run"); ap.add_argument("--from", dest="t0", type=float, default=0)
    ap.add_argument("--to", dest="t1", type=float, default=1e9); ap.add_argument("--bucket", type=int, default=30)
    a = ap.parse_args()
    rows = list(csv.DictReader(open(os.path.join(a.run, "results.jtl"))))
    base = int(rows[0]["timeStamp"])
    sec = lambda r: (int(r["timeStamp"]) - base) / 1000
    main_rows = [r for r in rows if not r["label"].startswith(("LOCKOUT", "CANARY", "SPIKE"))]
    span = (int(rows[-1]["timeStamp"]) - base) / 1000
    print(f"samples={len(rows)} duration~{span:.0f}s  main-flow={len(main_rows)}")

    def line(tag, rs, secs):
        s = stats(rs)
        print(f"{tag:28s} n={s['n']:8d} req/s={s['n']/max(secs,1):7.0f} avg={s['avg']:6.1f} p50={s['p50']:4d} p95={s['p95']:5d} p99={s['p99']:5d} max={s['mx']:5d} err={s['err']} ({s['errp']:.2f}%)")
        return s
    line("whole run (main flow)", main_rows, span)
    win = [r for r in main_rows if a.t0 <= sec(r) <= a.t1]
    wsecs = min(a.t1, span) - a.t0
    print(f"\nwindow {a.t0:.0f}-{min(a.t1, span):.0f}s:")
    ws = line("window (main flow)", win, wsecs)
    print("\nper label in window:")
    byl = collections.defaultdict(list)
    for r in win: byl[r["label"]].append(r)
    bad = []
    for k in sorted(byl):
        s = line("  " + k, byl[k], wsecs)
        if s["p95"] > SLO_P95 or s["errp"] > SLO_ERR: bad.append(k)
    for grp in ("LOCKOUT", "CANARY", "SPIKE"):
        g = [r for r in rows if r["label"].startswith(grp)]
        if g: line(f"{grp} (all)", g, span)
    print(f"\nover time ({a.bucket}s buckets, main flow):  t  req/s  threads  p50  p95  p99  max  err")
    b = collections.defaultdict(list)
    for r in main_rows: b[int(sec(r) // a.bucket)].append(r)
    for k in sorted(b):
        s = stats(b[k]); th = max(int(r["allThreads"]) for r in b[k])
        print(f"  {k*a.bucket:5d} {s['n']/a.bucket:7.0f} {th:6d} {s['p50']:4d} {s['p95']:4d} {s['p99']:4d} {s['mx']:5d} {s['err']:4d}")
    rp = os.path.join(a.run, "resources.csv")
    if os.path.exists(rp):
        rs = list(csv.DictReader(open(rp)))
        e0 = int(rs[0]["epoch"]); rw = [r for r in rs if a.t0 <= int(r["epoch"]) - e0 <= a.t1 + 5]
        f = lambda k, rr: [float(r[k]) for r in rr if r[k]]
        ncpu, nrss, jcpu = f("node_cpu", rw), f("node_ps_rss_mb", rw), f("java_cpu", rw)
        if not ncpu: ncpu, jcpu = [0.0], [0.0]
        tw = [int(r["time_wait"]) for r in rs if r["time_wait"]]
        print(f"\nresources in window: node cpu avg={sum(ncpu)/len(ncpu):.1f} max={max(ncpu):.1f}% | node rss first={nrss[0]:.0f} max={max(nrss):.0f} last={nrss[-1]:.0f} MB | java cpu avg={sum(jcpu)/len(jcpu):.1f} max={max(jcpu):.1f}% | TIME_WAIT max={max(tw) if tw else 'n/a'}")
        allr = f("node_ps_rss_mb", rs); print(f"whole-run node rss max={max(allr):.0f} MB")
    newc = 100 * sum(int(r["Connect"]) > 0 for r in win) / max(1, len(win))
    print(f"Connect>0 in window: {newc:.2f}% of samples")
    print("\nSLO (D7) in window:")
    print(f"  p95<{SLO_P95}ms & err<{SLO_ERR}% for every label: {'PASS' if not bad else 'FAIL ' + str(bad)}")
    if os.path.exists(rp):
        print(f"  node CPU<{SLO_CPU}%: {'PASS' if max(ncpu) < SLO_CPU else 'FAIL'} (max {max(ncpu):.1f}) | node RSS<{SLO_RSS}MB: {'PASS' if max(nrss) < SLO_RSS else 'FAIL'} (max {max(nrss):.0f})")


if __name__ == "__main__":
    main()
