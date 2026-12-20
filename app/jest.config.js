module.exports = {
  preset: "jest-expo",
  testTimeout: 30000,
  testPathIgnorePatterns: ["/node_modules/"],
  reporters: ["default", ["jest-junit", { outputDirectory: "reports", outputName: "jest-app.xml" }]],
};
