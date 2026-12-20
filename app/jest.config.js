module.exports = {
  preset: "jest-expo",
  testPathIgnorePatterns: ["/node_modules/"],
  reporters: ["default", ["jest-junit", { outputDirectory: "reports", outputName: "jest-app.xml" }]],
};
