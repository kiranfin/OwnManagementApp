import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { NOTIFICATION_KINDS } from "./notificationKinds";

export type NotificationPermissionStatus = "denied" | "granted" | "unknown";

export const dueReminderChannelId = "due-reminders";

/** Channel of the backend messages about the shared household. The id must match `SHARED_PUSH_CHANNEL_ID` of the backend. */
export const sharedPushChannelId = "shared-household";

/** Channel of the backend messages of the Uni module (new deadline, sync problem). The id must match `UNI_PUSH_CHANNEL_ID` of the backend. */
export const uniPushChannelId = "uni";

/** Channel of the backend messages of Finanzen (a bank approval or a Scalable login is due). Must match `FINANCE_PUSH_CHANNEL_ID` of the backend. */
export const financePushChannelId = "finance";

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

/** Creates the channels the backend sends to: the shared household one, Uni and Finanzen. */
export async function ensurePushChannels() {
  if (Platform.OS !== "android") return;

  const channels = [
    { id: sharedPushChannelId, name: "Geteilter Haushalt" },
    { id: uniPushChannelId, name: "Uni" },
    { id: financePushChannelId, name: "Finanzen" }
  ];

  await Promise.all(
    channels.map(({ id, name }) =>
      Notifications.setNotificationChannelAsync(id, {
        importance: Notifications.AndroidImportance.DEFAULT,
        name,
        sound: "default",
        vibrationPattern: [0, 250, 250, 250]
      })
    )
  );
}

let channelsCreated: Promise<void> | null = null;

/**
 * Creates the channels of the local reminders: the shared one for the other modules and one per type with its own look.
 * Once per process, every plan of the reminders calls it.
 */
export function ensureNotificationChannel() {
  channelsCreated ??= createNotificationChannels().catch((error: unknown) => {
    // A failed attempt must not stick, the next plan tries again.
    channelsCreated = null;
    throw error;
  });
  return channelsCreated;
}

async function createNotificationChannels() {
  if (Platform.OS !== "android") return;

  const channels = [{ id: dueReminderChannelId, name: "Fälligkeiten" }, ...Object.values(NOTIFICATION_KINDS).map((kind) => ({ id: kind.channelId, name: kind.channelName }))];
  await Promise.all(
    channels.map(({ id, name }) =>
      Notifications.setNotificationChannelAsync(id, {
        importance: Notifications.AndroidImportance.DEFAULT,
        name,
        sound: "default",
        vibrationPattern: [0, 250, 250, 250]
      })
    )
  );
}
