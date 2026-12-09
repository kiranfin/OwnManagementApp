import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { HEALTH_WATER_CATEGORY } from "./requests/healthRequests";

export const ADD_WATER_ACTION = "health-add-water";
export const LATER_ACTION = "health-later";
/** Minutes until the reminder comes back after "Später". */
export const SNOOZE_MINUTES = 30;

/**
 * Registers the buttons of the water reminder. "+250 ml" opens the app so the entry can be sent from there, which also works
 * when the app was closed. "Später" only plans the reminder again.
 */
export async function registerHealthNotificationCategory() {
  if (Platform.OS === "web") return;
  await Notifications.setNotificationCategoryAsync(HEALTH_WATER_CATEGORY, [
    { buttonTitle: "+250 ml", identifier: ADD_WATER_ACTION, options: { opensAppToForeground: true } },
    { buttonTitle: "Später", identifier: LATER_ACTION, options: { opensAppToForeground: false } }
  ]);
}
