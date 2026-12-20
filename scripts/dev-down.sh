#!/usr/bin/env bash
# Stops everything dev-up.sh started and removes its containers and volumes.
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$PWD/.local/bin:$PATH"
[ -f .local/serve-web.pid ] && kill "$(cat .local/serve-web.pid)" 2>/dev/null; rm -f .local/serve-web.pid
SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY:-down} docker compose down -v --remove-orphans
supabase stop --no-backup >/dev/null 2>&1
echo "local stack down"
