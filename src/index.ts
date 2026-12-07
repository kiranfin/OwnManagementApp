import "react-native-gesture-handler";
import { registerRootComponent } from "expo";
import { Platform } from "react-native";
import { registerWidgetTaskHandler } from "react-native-android-widget";
import { App } from "./App";
import { widgetTaskHandler } from "./widgets/widgetTaskHandler";

registerRootComponent(App);

// Homescreen widgets are drawn by a headless task that also runs while the app is closed.
if (Platform.OS === "android") registerWidgetTaskHandler(widgetTaskHandler);
