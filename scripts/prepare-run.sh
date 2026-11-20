#!/usr/bin/env bash
# Reset the SUT and seed it for a test run (docs/test-design.md D10):
# restart backend (reseeds DB, resets lockout/orders/carts) -> seed users/products -> regenerate CSVs.
# Usage: bash scripts/prepare-run.sh
set -eu
cd "$(dirname "$0")/.."
bash scripts/start-sut.sh
python3 scripts/seed_data.py
PID=$(lsof -tiTCP:3000 -sTCP:LISTEN | head -1)
echo "backend pid=$PID rss=$(ps -o rss= -p "$PID" | awk '{printf "%.1f MB", $1/1024}')"
