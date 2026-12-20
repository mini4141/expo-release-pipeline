#!/usr/bin/env bash
# Builds the Expo web app twice, one build per update channel.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source .local/env
runtime="$(node app/scripts/runtime-version.cjs)"
for channel in production experiment; do
  ( cd app && CI=1 EXPO_PUBLIC_CHANNEL="$channel" EXPO_PUBLIC_RUNTIME_VERSION="$runtime" \
      EXPO_PUBLIC_UPDATES_URL="${PUBLIC_UPDATES_URL:-http://127.0.0.1:3100}" \
      EXPO_PUBLIC_SUPABASE_URL="${PUBLIC_SUPABASE_URL:-http://127.0.0.1:54321}" \
      EXPO_PUBLIC_SUPABASE_ANON_KEY="${PUBLIC_SUPABASE_ANON_KEY:-$SUPABASE_ANON_KEY}" \
      pnpm exec expo export --platform web --output-dir "../.local/web-$channel" >/dev/null )
  echo "built web-$channel (runtime $runtime)"
done
