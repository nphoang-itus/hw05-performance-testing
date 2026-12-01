#!/usr/bin/env python3
"""Check data/browse.csv against the LIVE backend before a read-heavy run.

Why: the backend reseeds on every restart, after which product ids above 5 return
HTTP 200 with `{}` and every search returns 200 `[]` (docs/analysis traps #1 and #11), so a
test would stay green while measuring nothing. This script fails loudly instead.

Checks
  CSV shape   header, 500 rows, ids are integers, keywords match ^[a-z0-9]+$ (no quote, %, space,
              non-ASCII: traps #6-#9)
  ids         every product_id1/2 -> GET /api/products/:id returns HTTP 200 and body.id == id
  keywords    every distinct keyword -> HTTP 200, JSON array, >= MIN_HITS rows, each with an id
  report      price type per id parity (odd int, even string: trap #2), response size per keyword
              (trap #14), distinct counts

Usage: python3 scripts/verify_browse.py [--base http://localhost:3000] [--csv data/browse.csv]
Exit code 0 = all good, 1 = at least one check failed. Read-only: only sends GET requests.
"""
import argparse
import csv
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter

MIN_HITS = 5
EXPECTED_ROWS = 500
HEADER = ["keyword1", "product_id1", "keyword2", "product_id2"]


def get(base, path):
    try:
        with urllib.request.urlopen(base + path, timeout=15) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except OSError as e:
        sys.exit(f"backend not reachable at {base}: {e}. Run scripts/start-sut.sh")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:3000")
    ap.add_argument("--csv", default="data/browse.csv")
    args = ap.parse_args()
    problems = []

    with open(args.csv, newline="", encoding="utf-8") as f:
        rows = list(csv.reader(f))
    if rows[0] != HEADER:
        problems.append(f"header {rows[0]} != {HEADER}")
    rows = rows[1:]
    if len(rows) != EXPECTED_ROWS:
        problems.append(f"{len(rows)} rows, expected {EXPECTED_ROWS}")

    keywords, ids = Counter(), Counter()
    for n, r in enumerate(rows, start=2):
        if len(r) != 4:
            problems.append(f"line {n}: {len(r)} columns")
            continue
        for kw in (r[0], r[2]):
            if not re.fullmatch(r"[a-z0-9]+", kw):
                problems.append(f"line {n}: keyword {kw!r} is not [a-z0-9]+")
            keywords[kw] += 1
        for pid in (r[1], r[3]):
            if not pid.isdigit():
                problems.append(f"line {n}: product id {pid!r} is not an integer")
            else:
                ids[int(pid)] += 1

    # ids: content assertion, the same one the JMeter plan makes ($.id == product_id)
    price_types = {"odd": Counter(), "even": Counter()}
    for pid in sorted(ids):
        s, body = get(args.base, f"/api/products/{pid}")
        try:
            obj = json.loads(body)
        except ValueError:
            problems.append(f"id {pid}: HTTP {s}, body is not JSON")
            continue
        if s != 200 or obj.get("id") != pid:
            problems.append(f"id {pid}: HTTP {s}, body.id={obj.get('id')!r} (empty {{}} means not seeded)")
            continue
        price_types["even" if pid % 2 == 0 else "odd"][type(obj["price"]).__name__] += 1

    # keywords: must hit enough rows, otherwise the `$[0].id` assertion passes only by luck
    sizes = {}
    for kw in sorted(keywords):
        s, body = get(args.base, "/api/products?search=" + urllib.parse.quote(kw))
        try:
            arr = json.loads(body)
        except ValueError:
            problems.append(f"keyword {kw!r}: HTTP {s}, body is not JSON")
            continue
        if s != 200 or not isinstance(arr, list):
            problems.append(f"keyword {kw!r}: HTTP {s}, not a JSON array")
        elif len(arr) < MIN_HITS or not all("id" in p for p in arr):
            problems.append(f"keyword {kw!r}: only {len(arr)} hits (need >= {MIN_HITS})")
        else:
            sizes[kw] = (len(arr), len(body))

    print(f"CSV: {len(rows)} rows | distinct keywords {len(keywords)} | distinct product ids {len(ids)}"
          f" (range {min(ids)}-{max(ids)})" if ids else "CSV: no ids")
    print(f"price type by id parity: odd={dict(price_types['odd'])} even={dict(price_types['even'])}"
          " (expected odd=int, even=str: trap #2)")
    if sizes:
        lo, hi = min(sizes, key=lambda k: sizes[k][1]), max(sizes, key=lambda k: sizes[k][1])
        total = sum(keywords[k] for k in sizes)
        avg = sum(keywords[k] * sizes[k][1] for k in sizes) / total
        print(f"search response size: min {sizes[lo][1]} B ({lo}, {sizes[lo][0]} rows), "
              f"max {sizes[hi][1]} B ({hi}, {sizes[hi][0]} rows), weighted avg {avg:.0f} B (trap #14)")
    if problems:
        print(f"FAIL: {len(problems)} problem(s)")
        for p in problems[:20]:
            print("  -", p)
        sys.exit(1)
    print("PASS: browse.csv matches the live backend")


if __name__ == "__main__":
    main()
