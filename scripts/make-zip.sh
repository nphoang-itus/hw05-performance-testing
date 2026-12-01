#!/usr/bin/env bash
# Build the submission zip 23120264_HW05_AI_Performance_<grade>.zip from an allow-list and fail if it is over the size limit.
# Usage: bash scripts/make-zip.sh 090 [limit-MB, default 20]
# The big raw .jtl.gz (Stress, Endurance, Spike run-1) are NOT included: they stay in the public repo (see README).
set -eu
cd "$(dirname "$0")/.."
grade="${1:?usage: make-zip.sh <self-grade, e.g. 090> [limit-MB]}"; limit="${2:-20}"
name="23120264_HW05_AI_Performance_${grade}.zip"; root="23120264_HW05_AI_Performance_${grade}"
bash scripts/md2pdf.sh docs/report.md docs/ai-critique.md docs/ai-audit-report.md >/dev/null
stage=$(mktemp -d)/$root; mkdir -p "$stage"
cp README.md "$stage/"
mkdir -p "$stage/docs" "$stage/docs/ai" "$stage/evidence" "$stage/.claude/skills"
for f in report.md report.pdf ai-audit-report.md ai-audit-report.pdf ai-critique.md ai-critique.pdf git-commit-log.txt \
         test-design.md ci-proposal.md skill-proposal.md endpoint-proposal.md; do cp "docs/$f" "$stage/docs/"; done
cp -R docs/analysis docs/issues docs/figures "$stage/docs/"; rm -rf "$stage/docs/analysis/probe"
cp docs/ai/prompt-log.md "$stage/docs/ai/"; [ -d docs/ai/task2 ] && cp -R docs/ai/task2 "$stage/docs/ai/"
mkdir -p "$stage/docs/skill-demo"; cp docs/skill-demo/*.jmx docs/skill-demo/README.md "$stage/docs/skill-demo/"; cp -R docs/skill-demo/results "$stage/docs/skill-demo/"
cp -R testplans data scripts "$stage/"; cp -R .claude/skills/perf-testing "$stage/.claude/skills/"
cp -R evidence/hardware evidence/github-issues "$stage/evidence/"
for sc in load stress spike endurance; do
  for r in results/$sc/run-*; do
    [ -d "$r" ] || continue; d="$stage/$r"; mkdir -p "$d"
    cp "$r"/analysis.txt "$r"/resources.csv "$d/" 2>/dev/null || true
    if [ "$(basename "$r")" = run-1 ]; then cp -R "$r"/report "$r"/cmd.txt "$d/" 2>/dev/null || true; fi
  done
done
cp results/load/run-1/results.jtl "$stage/results/load/run-1/"          # raw .jtl that fits (2 MB)
cp results/spike/run-1-errors.jtl "$stage/results/spike/"               # raw error rows shown in View Results Tree
find "$stage" -name .DS_Store -delete
rm -f "../$name"; (cd "$(dirname "$stage")" && zip -r -q "$OLDPWD/../$name" "$root")
size=$(du -m "../$name" | cut -f1); echo "Wrote ../$name (${size} MB, limit ${limit} MB)"
[ "$size" -lt "$limit" ] || { echo "ERROR: zip is not under ${limit} MB"; exit 1; }
