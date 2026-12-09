import * as Notifications from "expo-notifications";
import { dueReminderChannelId } from "../permissions";

/** Tag on every notification the scheduler owns, so it can cancel exactly those and nothing else. */
export const notificationOwner = "own-management-due-reminder";

type DateRequestInput = {
  body: string;
  /** Action buttons of the notification (see `healthNotifications.ts`). */
  categoryIdentifier?: string;
  /** Extra payload, `owner` is added here. */
  data: Record<string, string>;
  date: Date;
  identifier: string;
  title: string;
};

/** A local notification that fires once at `date` on the due reminder channel. */
export function buildDateRequest({ body, categoryIdentifier, data, date, identifier, title }: DateRequestInput): Notifications.NotificationRequestInput {
  return {
    content: {
      body,
      categoryIdentifier,
      data: { ...data, owner: notificationOwner },
      sound: "default",
      title
    },
    identifier,
    trigger: {
      channelId: dueReminderChannelId,
      date,
      type: Notifications.SchedulableTriggerInputTypes.DATE
    }
  };
}
