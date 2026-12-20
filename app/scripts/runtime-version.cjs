// Prints the runtime version for the current native inputs (same rule app.config.ts uses).
const pkg = require("../package.json");
const { runtimeVersion } = require("../versioning");
const nativeConfig = { newArch: true, scheme: "traininglog", android: { package: "dev.alvie.traininglog" } };
process.stdout.write(process.env.EXPO_PUBLIC_RUNTIME_VERSION ?? runtimeVersion({ dependencies: pkg.dependencies, nativeConfig }));
