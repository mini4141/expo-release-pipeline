#!/usr/bin/env bash
# Runs every local test layer, writes reports to proof/phase1-local/tests/ and exits non-zero if any layer fails.
. "$(dirname "$0")/lib.sh"
OUT=proof/phase1-local/tests; mkdir -p "$OUT" reports app/reports updates-server/reports
bash scripts/gen-keys.sh >/dev/null
declare -a RESULTS; FAIL=0
layer() { # layer <name> <command...>
  local name="$1"; shift
  log "== $name"
  if "$@" > "$OUT/$name.log" 2>&1; then RESULTS+=("PASS  $name"); else RESULTS+=("FAIL  $name"); FAIL=1; tail -15 "$OUT/$name.log" >&2; fi
}
layer lint-types      bash -c 'pnpm --filter app lint && pnpm --filter dashboard lint'
layer jest-app        pnpm --filter app test
layer updates-contract pnpm --filter updates-server test
layer fastlane-validate bash scripts/fastlane-validate.sh
if curl -fs http://127.0.0.1:3100/healthz >/dev/null 2>&1; then
  layer playwright-e2e pnpm exec playwright test
else
  RESULTS+=("FAIL  playwright-e2e (stack not running: scripts/dev-up.sh)"); FAIL=1
fi
cp app/reports/jest-app.xml "$OUT/" 2>/dev/null || true
cp updates-server/reports/updates-server.xml "$OUT/" 2>/dev/null || true
cp reports/playwright.xml "$OUT/" 2>/dev/null || true
rm -rf "$OUT/playwright-report"; cp -r reports/playwright-report "$OUT/playwright-report" 2>/dev/null || true
{ echo "test-all @ $(date -u +%FT%TZ)"; printf '%s\n' "${RESULTS[@]}"; } | tee "$OUT/summary.txt"
exit $FAIL
