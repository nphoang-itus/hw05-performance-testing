#!/usr/bin/env bash
# Screenshot of scripts/repro-bugs.sh <N> in its own iTerm2 window (cropped to that window): shoot-bug.sh <N> <name>
# Restarts the backend first so every repro starts from a clean DB (no lockout, no orders).
set -eu
N=$1; NAME=$2; ROOT=$(cd "$(dirname "$0")/.." && pwd); OUT="$ROOT/evidence/issues/$NAME.png"
bash "$ROOT/scripts/start-sut.sh" >/dev/null
WID=$(osascript <<OSA
tell application "iTerm2"
  activate
  set w to (create window with default profile command "/bin/zsh -lc 'cd $ROOT && stty -echo && clear && bash scripts/repro-bugs.sh $N; echo; echo --- done - press enter ---; read'")
  set bounds of w to {80, 60, 1180, 860}
  return id of w
end tell
OSA
)
sleep 6
osascript -e 'tell application "iTerm2" to activate'
B=$(osascript -e "tell application \"iTerm2\" to get bounds of window id $WID" | tr -d ' ')
IFS=, read -r L T R BT <<<"$B"
screencapture -x -R "$L,$T,$((R-L)),$((BT-T))" "$OUT"
osascript -e "tell application \"iTerm2\" to tell window id $WID
  tell current session to write text \"\"
  close
end tell" >/dev/null 2>&1 || true
echo "saved $OUT"
