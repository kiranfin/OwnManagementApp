// @ts-check
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

/**
 * Lint rules for the app: Expo's base (React, hooks, imports, TypeScript) plus the code rules from
 * AGENTS.md that a linter can check.
 */
module.exports = defineConfig([
  expoConfig,
  { ignores: ["android/", "ios/", ".expo/", "coverage/", "node_modules/", "dist/", "src-tauri/"] },
  {
    rules: {
      "react-hooks/exhaustive-deps": "error",
      // A plain controlled TextInput writes text backwards inside a BottomSheet, see components/ui/Input.tsx.
      "no-restricted-imports": ["error", { paths: [{ name: "react-native", importNames: ["TextInput", "TextInputProps"], message: "Use Input from src/components/ui/Input." }] }]
    }
  },
  {
    files: ["src/components/ui/Input.tsx"],
    rules: {
      "no-restricted-imports": "off"
    }
  },
  {
    // Expo registers the TypeScript plugin only for TypeScript files.
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // `_` marks values that are left out on purpose, for example when destructuring a field away.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true, varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "error"
    }
  },
  {
    // jest.mock factories are hoisted above the imports, so they load their modules with require.
    files: ["jest.setup.ts", "**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "@typescript-eslint/no-require-imports": "off"
    }
  }
]);
