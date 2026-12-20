#!/usr/bin/env bash
# Local Android release build: expo prebuild + Gradle assembleRelease (arm64 only), signed with a generated debug keystore.
# Output: app/android/app/build/outputs/apk/release/app-release.apk and .local/build-info.txt
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
if command -v cygpath >/dev/null; then
  WIN=1; GRADLEW=./gradlew.bat; EXE=.exe; JAVA_BIN="$(cygpath -u "${JAVA_HOME:-C:/Program Files/Java/jdk-21}")/bin"; mpath() { cygpath -m "$1"; }
else
  WIN=0; GRADLEW=./gradlew; EXE=; JAVA_BIN="$JAVA_HOME/bin"; mpath() { echo "$1"; }
fi
export CI=1
export ANDROID_HOME="${ANDROID_HOME:-$ROOT/.local/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-$ROOT/.local/gradle}"
export EXPO_PUBLIC_CHANNEL="${CHANNEL:-production}"
export EXPO_CHANNEL="$EXPO_PUBLIC_CHANNEL"
bash scripts/gen-keys.sh >/dev/null
cd app
pnpm exec expo prebuild --platform android --no-install --clean >/dev/null
mkdir -p "$ROOT/.local/keys"
if [ ! -f "$ROOT/.local/keys/debug.keystore" ]; then
  "$JAVA_BIN/keytool" -genkey -v -keystore "$(mpath "$ROOT/.local/keys/debug.keystore")" \
    -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US" >/dev/null
fi
cp "$ROOT/.local/keys/debug.keystore" android/app/debug.keystore
printf '\norg.gradle.jvmargs=-Xmx3g -XX:MaxMetaspaceSize=768m\nreactNativeArchitectures=arm64-v8a\norg.gradle.daemon=false\n' >> android/gradle.properties
echo "sdk.dir=$(mpath "$ANDROID_HOME")" > android/local.properties
cd android
"$GRADLEW" :app:assembleRelease --no-daemon --console=plain
APK=app/build/outputs/apk/release/app-release.apk
BT="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)"
{
  echo "apk: $APK ($(du -h "$APK" | cut -f1))"
  "$BT/aapt2$EXE" dump badging "$APK" | grep -E "^package:|^sdkVersion|^targetSdkVersion"
} | tee "$ROOT/.local/build-info.txt"
