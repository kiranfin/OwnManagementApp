const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const config = getDefaultConfig(__dirname);

// Cargo builds into this folder: gigabytes that Metro must neither index nor watch.
const RUST_BUILD = /[\\/]src-tauri[\\/]target[\\/]/;
config.resolver.blockList = [config.resolver.blockList, RUST_BUILD].flat().filter(Boolean);

/**
 * Packages the web build leaves out. The Android ones have no web version and are only called behind a `Platform.OS`
 * check, the sheet is an optional part of HeroUI Native that the app does not use.
 */
const EMPTY_ON_WEB = new Set([
  "@lodev09/react-native-true-sheet",
  "@lodev09/react-native-true-sheet/reanimated",
  "react-native-android-widget",
  "react-native-health-connect"
]);
/** Packages the web build replaces with a stand-in of its own. */
const WEB_STAND_INS = {
  "expo-notifications": path.join(__dirname, "src/web/notifications.ts"),
  "expo-secure-store": path.join(__dirname, "src/web/secureStore.ts")
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web") {
    if (EMPTY_ON_WEB.has(moduleName)) return { type: "empty" };
    if (Object.hasOwn(WEB_STAND_INS, moduleName)) return { filePath: WEB_STAND_INS[moduleName], type: "sourceFile" };
    // The ESM files of zustand use `import.meta`, which the classic script of the web bundle cannot load. Its CommonJS files do not.
    if (moduleName === "zustand" || moduleName.startsWith("zustand/")) return context.resolveRequest({ ...context, isESMImport: false }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// withUniwindConfig must be the outermost wrapper.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./src/uniwind-types.d.ts"
});
