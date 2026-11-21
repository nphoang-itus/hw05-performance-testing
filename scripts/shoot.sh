#!/usr/bin/env bash
# Take full-screen screenshots at given offsets (seconds from now): shoot.sh <prefix> <t1> [t2 ...]
# e.g. shoot.sh evidence/screenshots/load-run2 90 200   -> load-run2-t090s.png, load-run2-t200s.png
P=$1; shift; START=$(date +%s)
for t in "$@"; do
  now=$(( $(date +%s) - START )); [ "$t" -gt "$now" ] && sleep $(( t - now ))
  screencapture -x "$(printf '%s-t%03ds.png' "$P" "$t")"
done
