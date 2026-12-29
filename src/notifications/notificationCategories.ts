import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isDesktop } from "../web/desktop";
import { HOUSEHOLD_CATEGORY, HOUSEHOLD_LATE_CATEGORY, REMINDER_ACTIONS, TODO_CATEGORY, WATCH_EPISODE_CATEGORY } from "./notificationKinds";
import { HEALTH_WATER_CATEGORY } from "./requests/healthRequests";

export const ADD_WATER_ACTION = "health-add-water";
export const LATER_ACTION = "health-later";

/** A button that does its work in the background, without bringing the app to the front. */
const background = { opensAppToForeground: false };

const DONE = { buttonTitle: "Erledigt", identifier: REMINDER_ACTIONS.done, options: background };
const IN_ONE_HOUR = { buttonTitle: "In 1 Std.", identifier: REMINDER_ACTIONS.inOneHour, options: background };

/**
 * Registers the buttons of every reminder category. The buttons never open the app, their work is done by
 * `notificationActionHandler.ts`. "+250 ml" is the exception: it opens the app so the entry is sent from there, which also works
 * when the app was closed.
 */
export async function registerNotificationCategories() {
  // A plain browser has no notifications, the Windows app shows these buttons on its own ones.
  if (Platform.OS === "web" && !isDesktop) return;
  await Promise.all([
    Notifications.setNotificationCategoryAsync(HEALTH_WATER_CATEGORY, [
      { buttonTitle: "+250 ml", identifier: ADD_WATER_ACTION, options: { opensAppToForeground: true } },
      { buttonTitle: "Später", identifier: LATER_ACTION, options: background }
    ]),
    Notifications.setNotificationCategoryAsync(TODO_CATEGORY, [
      DONE,
      { buttonTitle: "In 15 Min.", identifier: REMINDER_ACTIONS.inFifteenMinutes, options: background },
      { buttonTitle: "Morgen", identifier: REMINDER_ACTIONS.tomorrow, options: background }
    ]),
    Notifications.setNotificationCategoryAsync(HOUSEHOLD_CATEGORY, [DONE, { buttonTitle: "Heute Abend", identifier: REMINDER_ACTIONS.evening, options: background }, IN_ONE_HOUR]),
    Notifications.setNotificationCategoryAsync(HOUSEHOLD_LATE_CATEGORY, [DONE, IN_ONE_HOUR]),
    Notifications.setNotificationCategoryAsync(WATCH_EPISODE_CATEGORY, [{ buttonTitle: "Gesehen", identifier: REMINDER_ACTIONS.watched, options: background }])
  ]);
}
