#!/usr/bin/env bash
# Creates the GitHub Issues from docs/issues/*.md (run once, AFTER `git push`, so the screenshots resolve).
# Usage: bash scripts/create-issues.sh
set -eu
cd "$(dirname "$0")/.."
gh label create performance --color 1d76db --description 'Performance observation' 2>/dev/null || true
gh issue create --title "$(head -1 docs/issues/01-lockout.md)" --body "$(tail -n +3 docs/issues/01-lockout.md)" --label bug
gh issue create --title "$(head -1 docs/issues/02-checkout.md)" --body "$(tail -n +3 docs/issues/02-checkout.md)" --label bug
gh issue create --title "$(head -1 docs/issues/03-search-sqli.md)" --body "$(tail -n +3 docs/issues/03-search-sqli.md)" --label bug
gh issue create --title "$(head -1 docs/issues/04-unknown-id.md)" --body "$(tail -n +3 docs/issues/04-unknown-id.md)" --label bug
gh issue create --title "$(head -1 docs/issues/05-price-type.md)" --body "$(tail -n +3 docs/issues/05-price-type.md)" --label bug
gh issue create --title "$(head -1 docs/issues/06-login-password.md)" --body "$(tail -n +3 docs/issues/06-login-password.md)" --label bug
gh issue create --title "$(head -1 docs/issues/07-perf-connection-reset.md)" --body "$(tail -n +3 docs/issues/07-perf-connection-reset.md)" --label performance
gh issue create --title "$(head -1 docs/issues/08-perf-latency-knee.md)" --body "$(tail -n +3 docs/issues/08-perf-latency-knee.md)" --label performance
