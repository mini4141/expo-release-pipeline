#!/usr/bin/env bash
# Runs scripts/android-build.sh inside a Linux container (copy of the repo, Linux node_modules, SDK and Gradle caches in named volumes).
# Output: .local/android-out/app-release.apk and .local/build-info.txt
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
SRC="$(pwd -W 2>/dev/null || pwd)"
docker build -q -t erp-android-builder --label project=expo-release-pipeline scripts/android >/dev/null
mkdir -p .local/android-out
docker run --rm --label project=expo-release-pipeline \
  -v "$SRC:/src:ro" -v "$SRC/.local/android-out:/out" \
  -v erp-android-sdk:/opt/android-sdk -v erp-gradle:/root/.gradle \
  -e GITHUB_RUN_NUMBER="${GITHUB_RUN_NUMBER:-1}" erp-android-builder bash -c '
    set -euo pipefail
    mkdir -p /work && cd /src && tar --exclude=./node_modules --exclude=./.git --exclude=./.local --exclude=./app/android --exclude="*/node_modules" -cf - . | tar -xf - -C /work
    cd /work && mkdir -p .local && pnpm install --frozen-lockfile >/dev/null
    export GRADLE_USER_HOME=/root/.gradle
    bash scripts/android-build.sh
    cp app/android/app/build/outputs/apk/release/app-release.apk /out/ && cp .local/build-info.txt /out/'
cp .local/android-out/build-info.txt .local/build-info.txt
cat .local/build-info.txt
