#!/usr/bin/env bash
# Runs both fastlane validate lanes in a Ruby container (no Ruby on this PC).
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
version="$(node -p "require('./app/package.json').version")"
build="${GITHUB_RUN_NUMBER:-${BUILD_NUMBER:-1}}"
code="$(node -p "require('./app/versioning').versionCode('$version', $build)")"
mkdir -p fastlane/metadata/android/en-US/changelogs
printf 'Training Log %s: build %s.\n' "$version" "$build" > "fastlane/metadata/android/en-US/changelogs/$code.txt"
if command -v fastlane >/dev/null 2>&1; then
  ( cd fastlane/.. && VERSION_CODE="$code" BUILD_NUMBER="$build" fastlane android release_validate && VERSION_CODE="$code" BUILD_NUMBER="$build" fastlane ios release_validate )
else
  docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/w" -w /w -e VERSION_CODE="$code" -e BUILD_NUMBER="$build" -e BUNDLE_GEMFILE=/w/fastlane/Gemfile \
    --label project=expo-release-pipeline ruby:3.3-slim bash -c \
    'apt-get update -qq >/dev/null && apt-get install -y -qq build-essential git >/dev/null && bundle install --quiet --path /tmp/bundle && bundle exec fastlane android release_validate && bundle exec fastlane ios release_validate'
fi
