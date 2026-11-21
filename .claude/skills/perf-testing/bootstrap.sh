#!/usr/bin/env bash
# Copy the perf-testing scripts and templates into another project.
# Usage: bash .claude/skills/perf-testing/bootstrap.sh /path/to/new-project
set -eu
SRC="$(cd "$(dirname "$0")/../../.." && pwd)"
DST=${1:?usage: bootstrap.sh <target-project-dir>}
mkdir -p "$DST/scripts" "$DST/.claude/skills" "$DST/data" "$DST/testplans" "$DST/results"
for f in gen_jmx.py analyze_jtl.py perf_gate.py monitor.py run-test.sh prepare-run.sh start-sut.sh seed_data.py ailog.py; do
  cp "$SRC/scripts/$f" "$DST/scripts/$f"
done
cp -R "$SRC/.claude/skills/perf-testing" "$DST/.claude/skills/"
echo "copied scripts + skill to $DST"
echo "Next: edit scripts/start-sut.sh and prepare-run.sh (SUT path/port) and scripts/seed_data.py (your data),"
echo "      then copy a template spec from .claude/skills/perf-testing/templates/ and describe your endpoint group."
