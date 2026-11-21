#!/usr/bin/env bash
# One monitored run: reset + seed -> monitor -> JMeter CLI (+HTML report) -> stop monitor.
# Usage: bash scripts/run-test.sh <plan.jmx> <out-dir> [-Jname=value ...]
# Output dir gets: results.jtl, report/, resources.csv, netstat-{before,after}.txt, prepare.log, jmeter.out, cmd.txt
set -eu
cd "$(dirname "$0")/.."
PLAN=$1; OUT=$2; shift 2
[ -e "$OUT" ] && { echo "refusing to reuse existing $OUT (JMeter -o needs an empty/new dir)"; exit 1; }
mkdir -p "$OUT"
bash scripts/prepare-run.sh 2>&1 | tee "$OUT/prepare.log"
sleep 5   # let node go idle after seeding
echo "idle before run: $(top -pid "$(lsof -tiTCP:3000 -sTCP:LISTEN | head -1)" -l 2 -s 1 -stats cpu,rsize | tail -1)" | tee -a "$OUT/prepare.log"
netstat -s -p tcp > "$OUT/netstat-before.txt" 2>&1 || true
python3 scripts/monitor.py "$OUT/resources.csv" & MON=$!
trap 'kill $MON 2>/dev/null || true' EXIT
echo "jmeter -n -t $PLAN -l $OUT/results.jtl -e -o $OUT/report $*" > "$OUT/cmd.txt"
date "+start %F %T" | tee -a "$OUT/cmd.txt"
JVM_ARGS="${JVM_ARGS:--Xms1g -Xmx4g}" caffeinate -i jmeter -n -t "$PLAN" -l "$OUT/results.jtl" -e -o "$OUT/report" "$@" 2>&1 | tee "$OUT/jmeter.out" | grep --line-buffered -E "summary|Err:|rror occurred" || true
date "+end   %F %T" | tee -a "$OUT/cmd.txt"
kill $MON 2>/dev/null || true; wait $MON 2>/dev/null || true
netstat -s -p tcp > "$OUT/netstat-after.txt" 2>&1 || true
echo "done -> $OUT"
