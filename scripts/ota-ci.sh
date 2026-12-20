#!/usr/bin/env bash
# CI driver for the OTA workflows. Usage: scripts/ota-ci.sh publish <channel> <label> | promote | rollback
# The updates server runs inside the job; its data directory travels between workflow runs as the artifact "ota-store".
set -euo pipefail
cd "$(dirname "$0")/.."
action="${1:?publish|promote|rollback}"
export UPDATES_DATA_DIR="$PWD/.local/ota-data" UPDATES_SERVER_URL="http://127.0.0.1:3100" UPDATES_ADMIN_TOKEN="ci-$RANDOM$RANDOM"
export CODE_SIGNING_KEY_FILE="$PWD/.local/keys/private-key.pem"
mkdir -p "$UPDATES_DATA_DIR"
bash scripts/gen-keys.sh

# restore the latest store from an earlier run (any of the three workflows)
if [ -n "${GH_TOKEN:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
  run_id="$(gh run list -R "$GITHUB_REPOSITORY" --status success --limit 100 --json databaseId,workflowName,createdAt \
    --jq '[.[] | select(.workflowName == "ota-publish" or .workflowName == "promote" or .workflowName == "rollback")] | sort_by(.createdAt) | last | .databaseId // empty' || true)"
  if [ -n "$run_id" ]; then
    gh run download "$run_id" -R "$GITHUB_REPOSITORY" -n ota-store -D "$UPDATES_DATA_DIR" && echo "restored ota-store from run $run_id"
  else
    echo "no earlier ota-store artifact: starting empty"
  fi
fi

node updates-server/src/main.ts > .local/updates-server.log 2>&1 &
server_pid=$!
trap 'kill $server_pid 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -fs "$UPDATES_SERVER_URL/healthz" >/dev/null && break; sleep 1; done

runtime="$(node app/scripts/runtime-version.cjs)"
case "$action" in
  publish)
    channel="${2:?channel}"; label="${3:?label}"
    echo "== before"; node scripts/ota-check.mjs "$runtime"
    bash scripts/ota-publish.sh "$channel" "$label"
    ;;
  promote)
    echo "== before"; node scripts/ota-check.mjs "$runtime"
    node scripts/ota-admin.mjs promote experiment production "$runtime"
    ;;
  rollback)
    echo "== before"; node scripts/ota-check.mjs "$runtime"
    node scripts/ota-admin.mjs rollback production "$runtime"
    ;;
  *) echo "unknown action $action"; exit 2 ;;
esac
echo "== after"; node scripts/ota-check.mjs "$runtime" | tee .local/ota-after.txt
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then { echo "### OTA $action"; echo '```'; cat .local/ota-after.txt; echo '```'; } >> "$GITHUB_STEP_SUMMARY"; fi
