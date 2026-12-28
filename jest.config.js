const expoPreset = require("jest-expo/jest-preset");

// Packages that ship untranspiled TypeScript or ESM and must go through Babel, on top of the jest-expo list.
const TRANSPILED_PACKAGES = ["heroui-native", "lucide-react-native", "react-native-svg", "tailwind-variants", "tailwind-merge"];
const babelTransform = Object.entries(expoPreset.transform).find(([pattern]) => pattern.includes("[jt]sx?"))[1];

/** @type {import("jest").Config} */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  modulePathIgnorePatterns: ["<rootDir>/src-tauri/target/"],
  transform: {
    ...expoPreset.transform,
    // lucide-react-native publishes its single icon files as .mjs.
    "[.]mjs$": babelTransform
  },
  transformIgnorePatterns: [
    expoPreset.transformIgnorePatterns[0].replace("(?!(", `(?!(${TRANSPILED_PACKAGES.join("|")}|`),
    ...expoPreset.transformIgnorePatterns.slice(1)
  ]
};
