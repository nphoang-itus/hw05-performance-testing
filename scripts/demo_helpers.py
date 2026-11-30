#!/usr/bin/env python3
"""Two small read-only views of a results.jtl, used in the demo video.

  python3 scripts/demo_helpers.py lockout <results.jtl>   # lockout probe: label -> HTTP code
  python3 scripts/demo_helpers.py errors  <results.jtl>   # failed samples by type, label, and time window
  python3 scripts/demo_helpers.py percentiles <run-dir>   # exact percentiles from results.jtl vs report/statistics.json (rule 1)
"""
import collections, csv, json, sys


def rows(path):
    return list(csv.DictReader(open(path, newline="")))


def lockout(path):
    for r in rows(path):
        if r["label"].startswith("LOCKOUT"):
            print(f'{r["label"]}  ->  {r["responseCode"]}')


def errors(path):
    rs = rows(path)
    t0 = min(int(r["timeStamp"]) for r in rs)
    bad = [r for r in rs if r["success"] != "true"]
    print(f"samples={len(rs)}  failed={len(bad)} ({100 * len(bad) / max(1, len(rs)):.2f}%)")
    if not bad:
        return
    print("\nby type:")
    for (code, msg), n in collections.Counter((r["responseCode"][:48], r["responseMessage"][:48]) for r in bad).most_common(5):
        print(f"  {n:>7}  {code} | {msg}")
    print("\nby label:")
    for lab, n in collections.Counter(r["label"][:34] for r in bad).most_common(5):
        print(f"  {n:>7}  {lab}")
    ts = sorted((int(r["timeStamp"]) - t0) / 1000 for r in bad)
    print(f"\nfirst error at {ts[0]:.1f}s, last at {ts[-1]:.1f}s (seconds since first sample)")


def percentiles(run):
    e = sorted(int(r["elapsed"]) for r in rows(f"{run}/results.jtl") if r["label"][:2].isdigit())
    tot = json.load(open(f"{run}/report/statistics.json"))["Total"]
    pick = lambda p: e[min(len(e) - 1, int(len(e) * p / 100))]
    print(f"main-flow samples: {len(e)}   (ms)")
    print(f'{"":22}{"median":>8}{"p90":>8}{"p95":>8}{"p99":>8}')
    print(f'{"exact, from .jtl":22}{pick(50):>8}{pick(90):>8}{pick(95):>8}{pick(99):>8}')
    print(f'{"HTML report":22}{tot["medianResTime"]:>8}{tot["pct1ResTime"]:>8}{tot["pct2ResTime"]:>8}{tot["pct3ResTime"]:>8}')


if __name__ == "__main__":
    cmd, path = (sys.argv + [None, None])[1:3]
    {"lockout": lockout, "errors": errors, "percentiles": percentiles}.get(cmd, lambda p: sys.exit(__doc__))(path)
