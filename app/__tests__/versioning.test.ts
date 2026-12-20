import { buildNumber, runtimeVersion, versionCode } from "../versioning";

const base = { dependencies: { expo: "~58.1.4", "expo-updates": "~58.0.24", "react-native": "0.88.2", zod: "3.0.0" }, nativeConfig: { newArch: true } };

describe("versioning rule", () => {
  it("takes the build number from the CI run number", () => {
    expect(buildNumber({ GITHUB_RUN_NUMBER: "42" })).toBe(42);
    expect(buildNumber({})).toBe(1);
  });

  it("packs version and build into a monotonic android versionCode", () => {
    expect(versionCode("1.4.1", 7)).toBe(10_401_007);
    expect(versionCode("1.4.1", 8)).toBeGreaterThan(versionCode("1.4.1", 7));
    expect(versionCode("1.5.0", 1)).toBeGreaterThan(versionCode("1.4.9", 999));
  });

  it("keeps the runtime version when only JS-only dependencies change", () => {
    const withJsDep = { ...base, dependencies: { ...base.dependencies, zod: "4.0.0", lodash: "4.17.21" } };
    expect(runtimeVersion(withJsDep)).toBe(runtimeVersion(base));
  });

  it("changes the runtime version when native code changes, so an OTA update never targets the wrong binary", () => {
    const withNativeDep = { ...base, dependencies: { ...base.dependencies, "react-native-screens": "4.31.0" } };
    expect(runtimeVersion(withNativeDep)).not.toBe(runtimeVersion(base));
    expect(runtimeVersion({ ...base, nativeConfig: { newArch: false } })).not.toBe(runtimeVersion(base));
  });
});
