import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { ExpoConfig } from "expo/config";
import pkg from "./package.json";
import { buildNumber, runtimeVersion, versionCode } from "./versioning";

// One rule: the marketing version comes from package.json, which changesets bumps; the build number is the CI run number.
const version = pkg.version;
const build = buildNumber(process.env);
const updatesUrl = process.env.EXPO_PUBLIC_UPDATES_URL ?? "http://127.0.0.1:3100";
const certificate = "../.local/keys/certificate.pem";
const signed = existsSync(resolve(__dirname, certificate));

const nativeConfig = { newArch: true, scheme: "traininglog", android: { package: "dev.alvie.traininglog" } };

const config: ExpoConfig = {
  name: "Training Log",
  slug: "training-log",
  version,
  scheme: nativeConfig.scheme,
  orientation: "portrait",
  userInterfaceStyle: "light",
  platforms: ["android", "web"],
  plugins: ["expo-router"],
  experiments: { typedRoutes: false },
  web: { bundler: "metro", output: "single" },
  android: { package: nativeConfig.android.package, versionCode: versionCode(version, build) },
  runtimeVersion: process.env.EXPO_PUBLIC_RUNTIME_VERSION ?? runtimeVersion({ dependencies: pkg.dependencies, nativeConfig }),
  updates: {
    url: `${updatesUrl}/api/manifest`,
    enabled: true,
    checkAutomatically: "ON_LOAD",
    requestHeaders: { "expo-channel-name": process.env.EXPO_CHANNEL ?? "production" },
    ...(signed ? { codeSigningCertificate: certificate, codeSigningMetadata: { keyid: "main", alg: "rsa-v1_5-sha256" } } : {}),
  },
  extra: { build },
};

export default config;
