// Shared setup for every test file. Component tests render real components, so the native parts
// they touch are replaced here once instead of in every file.

// Gesture handler needs its native module replaced, sheets render GestureHandlerRootView and gesture detectors.
require("react-native-gesture-handler/jestSetup");

// Uniwind compiles className in the Metro transformer. Jest has no Metro, so classes stay plain props
// and the runtime API (also used inside heroui-native) is stubbed.
const mockColor = "#000000";
jest.mock("uniwind", () => ({
  Uniwind: { currentTheme: "light", setTheme: jest.fn(), updateCSSVariables: jest.fn() },
  // heroui-native reads theme colors through this hook and turns them into RGB, so it needs a valid color.
  useCSSVariable: (names: string | string[]) => (Array.isArray(names) ? names.map(() => mockColor) : mockColor),
  useResolveClassNames: () => ({}),
  useUniwind: () => ({ hasAdaptiveThemes: false, theme: "light" }),
  withUniwind: <T>(component: T) => component
}));

jest.mock("expo-secure-store", () => ({
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined)
}));

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

jest.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" },
  NotificationFeedbackType: { Success: "success", Warning: "warning", Error: "error" },
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined)
}));

jest.mock("react-native-keyboard-controller", () => require("react-native-keyboard-controller/jest"));
