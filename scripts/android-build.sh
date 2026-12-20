#!/usr/bin/env bash
# Local Android release build: expo prebuild + Gradle assembleRelease (arm64 only), signed with a generated debug keystore.
# Output: app/android/app/build/outputs/apk/release/app-release.apk and .local/build-info.txt
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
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
  "$(cygpath -u "${JAVA_HOME:-C:/Program Files/Java/jdk-21}")/bin/keytool" -genkey -v -keystore "$(cygpath -m "$ROOT/.local/keys/debug.keystore" 2>/dev/null || echo "$ROOT/.local/keys/debug.keystore")" \
    -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US" >/dev/null
fi
cp "$ROOT/.local/keys/debug.keystore" android/app/debug.keystore
printf '\norg.gradle.jvmargs=-Xmx3g -XX:MaxMetaspaceSize=768m\nreactNativeArchitectures=arm64-v8a\norg.gradle.daemon=false\n' >> android/gradle.properties
echo "sdk.dir=$(cygpath -m "$ANDROID_HOME" 2>/dev/null || echo "$ANDROID_HOME")" > android/local.properties
cd android
./gradlew.bat :app:assembleRelease --no-daemon --console=plain
APK=app/build/outputs/apk/release/app-release.apk
BT="$ANDROID_HOME/build-tools/36.0.0"
{
  echo "apk: $APK ($(du -h "$APK" | cut -f1))"
  "$BT/aapt2.exe" dump badging "$APK" | grep -E "^package:|^sdkVersion|^targetSdkVersion"
} | tee "$ROOT/.local/build-info.txt"
