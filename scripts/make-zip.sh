#!/usr/bin/env bash
# Build the submission zip: 23120264_HW05_AI_Performance_<grade>.zip (grade = self-assessed total, 3 digits, e.g. 090)
# Usage: bash scripts/make-zip.sh 090
set -eu
cd "$(dirname "$0")/.."
grade="${1:?usage: make-zip.sh <self-grade, e.g. 090>}"
name="23120264_HW05_AI_Performance_${grade}.zip"
bash scripts/gen-commit-log.sh
bash scripts/md2pdf.sh docs/report.md docs/ai-critique.md docs/ai-audit-report.md
rm -f "../$name"
# keep the zip small: skip the exploratory probe and any raw .jtl over 100 MB (their .jtl.gz copies are kept)
big=$(find results -name '*.jtl' -size +100M 2>/dev/null | tr '\n' ' ')
zip -r -q "../$name" . -x '.git/*' '.env' '*.DS_Store' '*.zip' 'results/probe/*' $big
echo "Wrote ../$name ($(du -h "../$name" | cut -f1))"
