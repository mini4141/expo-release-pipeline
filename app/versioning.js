const { createHash } = require("node:crypto");

/** Build number: the CI run number (one source of truth), 1 for a local build. */
/** @param {Record<string, string | undefined>} env */
function buildNumber(env) {
  const n = Number.parseInt(env.GITHUB_RUN_NUMBER ?? env.BUILD_NUMBER ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** Android versionCode packs the marketing version and the build number: 1.4.1 build 7 -> 10401007. */
/** @param {string} version @param {number} build */
function versionCode(version, build) {
  const [major, minor, patch] = version.split("-")[0].split(".").map(Number);
  return major * 10_000_000 + minor * 100_000 + patch * 1_000 + build;
}

const NATIVE_PREFIXES = ["expo-", "@expo/", "react-native-", "@react-native/", "@react-native-"];

/** A dependency changes the native binary when it ships native code. JS-only libraries do not. */
/** @param {string} name */
function isNativeDependency(name) {
  return name === "expo" || name === "react-native" || NATIVE_PREFIXES.some((p) => name.startsWith(p));
}

/**
 * Runtime version: a hash of everything that changes the native binary (native dependencies and
 * their versions, the Expo SDK, native app config). The marketing version and JS-only code are
 * deliberately not part of it, so an OTA update can only ever target a compatible binary.
 */
/** @param {{ dependencies: Record<string, string>, nativeConfig: Record<string, unknown> }} input */
function runtimeVersion(input) {
  const native = Object.entries(input.dependencies)
    .filter(([name]) => isNativeDependency(name))
    .sort(([a], [b]) => a.localeCompare(b));
  const hash = createHash("sha256").update(JSON.stringify({ native, config: input.nativeConfig })).digest("hex");
  return hash.slice(0, 16);
}

module.exports = { buildNumber, versionCode, isNativeDependency, runtimeVersion };
