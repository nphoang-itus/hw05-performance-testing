#!/usr/bin/env bash
# macOS only. One official-style run shown on screen for the evidence screenshots:
# iTerm2 window, left = scripts/run-test.sh (JMeter summariser), right = htop limited to node + java.
# iTerm2 is brought to the front before every screenshot (taken with `screencapture`).
# Usage: bash scripts/evidence-run.sh <plan.jmx> <out-dir> <shot-prefix> "<t1 t2 ...>" [-Jname=value ...]
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
PLAN=$1; OUT=$2; PFX=$3; OFFS=$4; shift 4
mkdir -p "$(dirname "$PFX")"
WID=$(osascript <<OSA
tell application "iTerm2"
  activate
  set w to (create window with default profile command "/bin/zsh -lc 'cd $ROOT && bash scripts/run-test.sh $PLAN $OUT $*; echo; echo FINISHED - press enter; read'")
  set bounds of w to {0, 30, 1512, 960}
  tell current session of w to split vertically with default profile command "/bin/zsh -lc 'sleep 17; htop -p \$(lsof -tiTCP:3000 -sTCP:LISTEN | head -1),\$(pgrep -f ApacheJMeter.jar | head -1)'"
  return id of w
end tell
OSA
)
echo "iTerm window id: $WID"
START=$(date +%s)
( sleep 21; osascript -e "tell application \"iTerm2\" to tell window id $WID
 repeat with s in sessions of current tab
  if (name of s) contains \"htop\" then tell s to write text \"H\" newline NO
 end repeat
end tell" ) &
for t in $OFFS; do
  now=$(( $(date +%s) - START )); [ "$t" -gt "$now" ] && sleep $(( t - now ))
  osascript -e 'tell application "iTerm2" to activate' -e "tell application \"iTerm2\" to tell window id $WID to select"; sleep 1
  screencapture -x "$(printf '%s-t%03ds.png' "$PFX" "$t")"
done
until grep -q '^end' "$OUT/cmd.txt" 2>/dev/null; do sleep 5; done
sleep 4
screencapture -x "$PFX-finished.png"
# close our window (the `read` prompt needs an Enter first); never touches other iTerm windows
osascript -e "tell application \"iTerm2\" to tell window id $WID
 repeat with s in sessions of current tab
  tell s to write text \"\"
 end repeat
 delay 1
 close
end tell" >/dev/null 2>&1 || true
echo "evidence run finished: $OUT"
