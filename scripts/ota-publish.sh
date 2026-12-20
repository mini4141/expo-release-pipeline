#!/usr/bin/env bash
# Usage: scripts/ota-publish.sh <channel> [label]
# Exports the Android JS bundle and publishes it to the updates server (UPDATES_SERVER_URL) on one channel.
set -euo pipefail
cd "$(dirname "$0")/.."
channel="${1:?channel (production|experiment)}"
version="$(node -p "require('./app/package.json').version")"
label="${2:-$version}"
runtime="$(node app/scripts/runtime-version.cjs)"
dist=".local/ota-dist-$channel"
rm -rf "$dist"
( cd app && CI=1 pnpm exec expo export --platform android --output-dir "../$dist" >/dev/null )
node scripts/ota-publish.mjs "$dist" "$channel" "$runtime" "$label"
