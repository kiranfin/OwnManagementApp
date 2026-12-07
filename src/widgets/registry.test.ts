import appConfig from "../../app.json";
import { WIDGET_NAMES } from "./registry";

jest.mock("../components/ui/icons", () => ({}));
jest.mock("react-native-android-widget", () => ({}));
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("expo-secure-store", () => ({}));
jest.mock("expo-constants", () => ({ expoConfig: { scheme: "ownmanagement" } }));

type WidgetPlugin = [string, { widgets: { name: string }[] }];

const plugins: unknown[] = appConfig.expo.plugins;
const widgetPlugin = plugins.find((plugin): plugin is WidgetPlugin => Array.isArray(plugin) && plugin[0] === "react-native-android-widget");

describe("widget registry", () => {
  it("registers exactly the widgets the app.json plugin declares", () => {
    const declared = widgetPlugin?.[1].widgets.map((widget) => widget.name).sort();
    expect(declared).toEqual([...WIDGET_NAMES].sort());
  });
});
