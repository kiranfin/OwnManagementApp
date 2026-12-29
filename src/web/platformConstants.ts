import { Platform } from "react-native";

/**
 * React Native for web has no `Platform.constants`, but HeroUI Native reads the React Native version from it as soon as it
 * is loaded and crashes without it. Import this file before anything that loads HeroUI Native. Other platforms are untouched.
 */
if (Platform.OS === "web" && !Platform.constants) Object.assign(Platform, { constants: {} });
