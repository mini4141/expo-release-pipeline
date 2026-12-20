#!/usr/bin/env bash
# Starts the whole local stack: Supabase CLI stack, updates server (+ Azurite), dashboard, two Expo web builds.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PWD/.local/bin:$PATH"
bash scripts/gen-keys.sh
supabase start >/dev/null
supabase status -o env 2>/dev/null | sed -n 's/^ANON_KEY="\(.*\)"$/SUPABASE_ANON_KEY=\1/p;s/^SERVICE_ROLE_KEY="\(.*\)"$/SUPABASE_SERVICE_ROLE_KEY=\1/p' > .local/env
set -a; source .local/env; set +a
docker compose up -d --build
for url in http://127.0.0.1:3100/healthz http://127.0.0.1:3200/healthz; do
  for _ in $(seq 1 60); do curl -fs "$url" >/dev/null && break; sleep 2; done
  curl -fs "$url" >/dev/null && echo "up: $url" || { echo "not healthy: $url"; docker compose logs --tail 30; exit 1; }
done
bash scripts/build-web.sh
nohup node scripts/serve-web.mjs > .local/serve-web.log 2>&1 &
echo $! > .local/serve-web.pid
echo "local stack up: updates 3100, dashboard 3200, app production 8081, app experiment 8082"
