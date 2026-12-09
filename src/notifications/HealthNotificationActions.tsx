import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { useNutritionActions } from "../hooks/useNutritionActions";
import { GLASS_ML } from "../utils/nutrition";
import { todayDay } from "../utils/nutritionDay";
import { ADD_WATER_ACTION, LATER_ACTION, registerHealthNotificationCategory, SNOOZE_MINUTES } from "./healthNotifications";
import { buildDateRequest } from "./requests/dateRequest";
import { HEALTH_WATER_CATEGORY } from "./requests/healthRequests";

/**
 * Handles the buttons of the water reminder, also when the app was started by tapping one (last response).
 * Mounted once at the app root. Renders nothing.
 */
export function HealthNotificationActions() {
  const response = Notifications.useLastNotificationResponse();
  const { addWater } = useNutritionActions();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    registerHealthNotificationCategory().catch((error) => console.warn("Health-Benachrichtigungen konnten nicht vorbereitet werden", error));
  }, []);

  useEffect(() => {
    if (!response) return;
    const content = response.notification.request.content;
    if (content.categoryIdentifier !== HEALTH_WATER_CATEGORY) return;
    const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
    if (handled.current === key) return;
    handled.current = key;

    if (response.actionIdentifier === ADD_WATER_ACTION) {
      void addWater(todayDay(), GLASS_ML);
    } else if (response.actionIdentifier === LATER_ACTION) {
      const date = new Date(Date.now() + SNOOZE_MINUTES * 60_000);
      Notifications.scheduleNotificationAsync(
        buildDateRequest({ body: content.body ?? "", categoryIdentifier: HEALTH_WATER_CATEGORY, data: { module: "health" }, date, identifier: `health-water-later-${date.getTime()}`, title: content.title ?? "Zeit für Wasser" })
      ).catch((error) => console.warn("Erinnerung konnte nicht verschoben werden", error));
    }
  }, [addWater, response]);

  return null;
}
