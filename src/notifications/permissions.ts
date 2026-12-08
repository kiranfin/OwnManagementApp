import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type NotificationPermissionStatus = "denied" | "granted" | "unknown";

export const dueReminderChannelId = "due-reminders";

/** Channel of the backend messages about the shared household. The id must match `SHARED_PUSH_CHANNEL_ID` of the backend. */
export const sharedPushChannelId = "shared-household";

function allowsNotifications(settings: Notifications.NotificationPermissionsStatus) {
  const permission = settings as Notifications.NotificationPermissionsStatus & { granted?: boolean; status?: string };

  return permission.granted === true || permission.status === "granted" || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  try {
    const settings = await Notifications.getPermissionsAsync();
    return allowsNotifications(settings) ? "granted" : "denied";
  } catch {
    return "unknown";
  }
}

export async function ensureNotificationPermissions() {
  const current = await Notifications.getPermissionsAsync();
  if (allowsNotifications(current)) return true;

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true
    }
  });

  return allowsNotifications(requested);
}

export async function ensureSharedChannel() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(sharedPushChannelId, {
    importance: Notifications.AndroidImportance.DEFAULT,
    name: "Geteilter Haushalt",
    sound: "default",
    vibrationPattern: [0, 250, 250, 250]
  });
}

export async function ensureNotificationChannel() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(dueReminderChannelId, {
    importance: Notifications.AndroidImportance.DEFAULT,
    name: "Fälligkeiten",
    sound: "default",
    vibrationPattern: [0, 250, 250, 250]
  });
}
