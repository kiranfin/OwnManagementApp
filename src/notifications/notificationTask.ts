import * as Notifications from "expo-notifications";
import { useNotificationSnoozeStore } from "../store/notificationSnooze.store";
import { ensureCacheRestored } from "../widgets/cache";
import { loadWidgetSession } from "../widgets/session";
import { handleNotificationAction, NotificationActionResponse } from "./notificationActionHandler";

/** Name of the background task that runs the notification buttons while the app is closed (Android). */
export const NOTIFICATION_ACTION_TASK = "notification-action-task";

type TaskBody = { data: Notifications.NotificationTaskPayload; error: unknown };

function isActionResponse(data: Notifications.NotificationTaskPayload): data is NotificationActionResponse {
  return "actionIdentifier" in data;
}

/**
 * Body of the task. Runs in a headless JavaScript context without the React tree, so the session, the cached data and
 * the snoozes are read from the device first, the same way the widgets do it.
 */
export async function runNotificationActionTask({ data, error }: TaskBody) {
  if (error) {
    console.warn("Benachrichtigungs-Task ist fehlgeschlagen", error);
    return;
  }
  if (!isActionResponse(data)) return;

  const session = await loadWidgetSession();
  if (!session) {
    console.warn("Benachrichtigungs-Task: Nicht angemeldet, die Aktion wurde nicht ausgeführt");
    return;
  }
  await ensureCacheRestored();
  await useNotificationSnoozeStore.persist.rehydrate();
  await handleNotificationAction(data);
}
