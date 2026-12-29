import "react-native-gesture-handler";
import "./web/platformConstants";
import { registerRootComponent } from "expo";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import { registerWidgetTaskHandler } from "react-native-android-widget";
import { Root } from "./desktop/Root";
import { NOTIFICATION_ACTION_TASK, runNotificationActionTask } from "./notifications/notificationTask";
import { widgetTaskHandler } from "./widgets/widgetTaskHandler";

registerRootComponent(Root);

// Homescreen widgets are drawn by a headless task that also runs while the app is closed.
if (Platform.OS === "android") registerWidgetTaskHandler(widgetTaskHandler);

// The buttons of the reminders (Erledigt, In 1 Std., ...) are run by a task that also works while the app is closed.
// It is defined at module scope on purpose: the headless start only runs this file, not the React tree.
if (Platform.OS === "android") {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(NOTIFICATION_ACTION_TASK, runNotificationActionTask);
  Notifications.registerTaskAsync(NOTIFICATION_ACTION_TASK).catch((error: unknown) => console.warn("Benachrichtigungs-Task konnte nicht angemeldet werden", error));
}
