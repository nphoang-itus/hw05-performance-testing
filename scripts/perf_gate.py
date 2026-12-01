#!/usr/bin/env python3
"""CI performance gate: compare a candidate run against a baseline run and exit 1 on regression.

Both arguments are directories holding a JMeter results.jtl (CSV). Only the main-flow labels
(01..07) are compared; LOCKOUT/CANARY/SPIKE-probe labels are ignored.

Rule per label (and for the whole main flow), p95 in ms:
    regress if  cand_p95 > max(base_p95 * REL, base_p95 + ABS_MS)
A baseline label missing from the candidate (empty file, crashed run) is a regression.
Error rate: regress if cand_err > base_err + ERR_PP (percentage points) or cand_err > ERR_CEIL.
REL/ABS_MS/ERR_PP/ERR_CEIL are chosen from the run-to-run noise measured in results/ (see docs/ci-proposal.md).

Several candidate dirs may be given (e.g. 3 repeated runs): the gate then uses the MEDIAN p95 and the MEDIAN error
rate per label across them, which is what docs/ci-proposal.md calls "median of 3 runs".

Usage: python3 scripts/perf_gate.py <baseline-run-dir> <candidate-run-dir> [<candidate-run-dir> ...] [--rel 1.5 --abs-ms 5 --err-pp 0.5 --err-ceil 2]
"""
import argparse
import csv
import math
import statistics
import sys
from collections import defaultdict


def pct(sorted_vals, p):
    return sorted_vals[min(len(sorted_vals) - 1, math.ceil(p / 100 * len(sorted_vals)) - 1)]


def load(run_dir):
    lat, err = defaultdict(list), defaultdict(int)
    with open(f"{run_dir}/results.jtl", newline="") as f:
        for r in csv.DictReader(f):
            lab = r["label"]
            if not lab[:2].isdigit():
                continue
            key = lab[:2]
            for k in (key, "ALL"):
                lat[k].append(int(r["elapsed"]))
                if r["success"] != "true":
                    err[k] += 1
    out = {}
    for k, v in lat.items():
        v.sort()
        out[k] = {"n": len(v), "p95": pct(v, 95), "p99": pct(v, 99), "err": 100 * err[k] / len(v)}
    return out


def median_runs(runs):
    """Per label: median p95 / p99 / error rate over several candidate runs (a single run is returned unchanged)."""
    if len(runs) == 1:
        return runs[0]
    out = {}
    for k in runs[0]:
        rs = [r[k] for r in runs if k in r]
        out[k] = {m: statistics.median(x[m] for x in rs) for m in ("n", "p95", "p99", "err")}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("baseline")
    ap.add_argument("candidate", nargs="+", help="one or more candidate run dirs (median is used when several)")
    ap.add_argument("--rel", type=float, default=1.5)
    ap.add_argument("--abs-ms", type=float, default=5)
    ap.add_argument("--err-pp", type=float, default=0.5)
    ap.add_argument("--err-ceil", type=float, default=2.0)
    a = ap.parse_args()
    base = load(a.baseline)
    cand = median_runs([load(d) for d in a.candidate])
    if len(a.candidate) > 1:
        print(f"candidate = median of {len(a.candidate)} runs")
    bad = 0
    print(f"{'label':6} {'base p95':>9} {'cand p95':>9} {'limit':>7} {'base err%':>9} {'cand err%':>9}  verdict")
    for k in sorted(base):
        if k not in cand:
            # a label that the baseline has but the candidate lacks means a crashed, empty or truncated run: never a PASS
            bad += 1
            print(f"{k:6} {base[k]['p95']:>9} {'-':>9} {'-':>7} {base[k]['err']:>9.2f} {'-':>9}  REGRESSION (missing in candidate)")
            continue
        b, c = base[k], cand[k]
        limit = max(b["p95"] * a.rel, b["p95"] + a.abs_ms)
        why = []
        if c["p95"] > limit:
            why.append("p95")
        if c["err"] > b["err"] + a.err_pp or c["err"] > a.err_ceil:
            why.append("err")
        bad += bool(why)
        print(f"{k:6} {b['p95']:>9} {c['p95']:>9} {limit:>7.1f} {b['err']:>9.2f} {c['err']:>9.2f}  "
              f"{'REGRESSION (' + ','.join(why) + ')' if why else 'ok'}")
    print("GATE:", "FAIL" if bad else "PASS")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
