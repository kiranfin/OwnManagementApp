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
 * The task gets the raw response of the native side, where the data of the notification is still a JSON string in
 * `dataString`. The listeners of the app get it already parsed into `data`, the handler expects that.
 */
export function parseTaskResponse(response: NotificationActionResponse): NotificationActionResponse {
  const { request } = response.notification;
  if (request.content.data) return response;

  const { dataString } = request.content as { dataString?: string };
  const data: Record<string, unknown> = dataString ? JSON.parse(dataString) : {};
  return { ...response, notification: { ...response.notification, request: { ...request, content: { ...request.content, data } } } };
}

async function runAction(response: NotificationActionResponse) {
  const session = await loadWidgetSession();
  if (!session) {
    console.warn("Benachrichtigungs-Task: Nicht angemeldet, die Aktion wurde nicht ausgeführt");
    return;
  }
  await ensureCacheRestored();
  await useNotificationSnoozeStore.persist.rehydrate();
  await handleNotificationAction(parseTaskResponse(response));
}

/**
 * Body of the task. Runs in a headless JavaScript context without the React tree, so the session, the cached data and
 * the snoozes are read from the device first, the same way the widgets do it. Nobody sees an error there, so it is logged.
 */
export async function runNotificationActionTask({ data, error }: TaskBody) {
  if (error) {
    console.warn("Benachrichtigungs-Task ist fehlgeschlagen", error);
    return;
  }
  if (!isActionResponse(data)) return;

  try {
    await runAction(data);
  } catch (caught) {
    console.warn("Benachrichtigungs-Task: Aktion ist fehlgeschlagen", caught);
  }
}
