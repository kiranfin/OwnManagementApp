import * as Notifications from "expo-notifications";
import { NOTIFICATION_KINDS, NotificationKindId } from "../notificationKinds";
import { dueReminderChannelId } from "../permissions";

/** Tag on every notification the scheduler owns, so it can cancel exactly those and nothing else. */
export const notificationOwner = "own-management-due-reminder";

type DateRequestInput = {
  body: string;
  /** Action buttons of the notification (see `notificationCategories.ts`). */
  categoryIdentifier?: string;
  /** Extra payload, `owner` is added here. */
  data: Record<string, string>;
  date: Date;
  identifier: string;
  /** Gives the notification the look of its type: color, header text, small icon and channel. Without it the default look is used. */
  kind?: NotificationKindId;
  title: string;
};

/** A local notification that fires once at `date`, on the channel of its type or the due reminder channel. */
export function buildDateRequest({ body, categoryIdentifier, data, date, identifier, kind, title }: DateRequestInput): Notifications.NotificationRequestInput {
  const look = kind ? NOTIFICATION_KINDS[kind] : null;

  return {
    content: {
      body,
      categoryIdentifier,
      color: look?.color,
      data: { ...data, ...(look ? { androidSmallIcon: look.smallIcon } : {}), owner: notificationOwner },
      sound: "default",
      subtitle: look?.subtitle,
      title
    },
    identifier,
    trigger: {
      channelId: look?.channelId ?? dueReminderChannelId,
      date,
      type: Notifications.SchedulableTriggerInputTypes.DATE
    }
  };
}
