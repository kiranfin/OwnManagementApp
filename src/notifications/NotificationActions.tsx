import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { useNutritionActions } from "../hooks/useNutritionActions";
import { GLASS_ML } from "../utils/nutrition";
import { todayDay } from "../utils/nutritionDay";
import { handleNotificationAction } from "./notificationActionHandler";
import { ADD_WATER_ACTION, registerNotificationCategories } from "./notificationCategories";

/**
 * Handles the buttons of the reminders while the app is open, also when the app was started by tapping one (last response).
 * Closed apps are served by the background task (`notificationTask.ts`). Mounted once at the app root. Renders nothing.
 */
export function NotificationActions() {
  const response = Notifications.useLastNotificationResponse();
  const { addWater } = useNutritionActions();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    registerNotificationCategories().catch((error) => console.warn("Benachrichtigungen konnten nicht vorbereitet werden", error));
  }, []);

  useEffect(() => {
    if (!response) return;
    const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
    if (handled.current === key) return;
    handled.current = key;

    // "+250 ml" opens the app and is sent from here, every other button is the same work the background task does.
    if (response.actionIdentifier === ADD_WATER_ACTION) {
      void addWater(todayDay(), GLASS_ML);
      return;
    }
    handleNotificationAction(response).catch((error) => console.warn("Aktion der Benachrichtigung ist fehlgeschlagen", error));
  }, [addWater, response]);

  return null;
}
