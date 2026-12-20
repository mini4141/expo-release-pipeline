# Linux Android build image: JDK 21, Node 24, pnpm and the Android SDK pieces Expo SDK 58 needs.
# (A Windows host build hits the 260-character path limit in the CMake object paths of the native libraries.)
FROM eclipse-temurin:21-jdk-jammy
RUN apt-get update -qq && apt-get install -y -qq curl unzip xz-utils git ca-certificates >/dev/null \
 && curl -fsSL https://nodejs.org/dist/v24.12.0/node-v24.12.0-linux-x64.tar.xz | tar -xJ -C /usr/local --strip-components=1 \
 && npm i -g pnpm@12.3.4 --no-audit --no-fund >/dev/null
ENV ANDROID_HOME=/opt/android-sdk
RUN mkdir -p $ANDROID_HOME/cmdline-tools \
 && curl -fsSL -o /tmp/ct.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip \
 && unzip -q /tmp/ct.zip -d $ANDROID_HOME/cmdline-tools && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest && rm /tmp/ct.zip \
 && yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses >/dev/null \
 && $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "build-tools;36.0.0" "ndk;27.1.12297006" "cmake;3.22.1" >/dev/null
