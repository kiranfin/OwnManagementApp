import { accentPresets, baseTokens } from "../theme/palette";

/** Types of reminders that get their own look: tone, small icon, header text, channel and buttons. */
export type NotificationKindId = "household" | "todo" | "watchlist";

type NotificationKind = {
  /** Categories with the action buttons of this kind. */
  categoryIds: readonly string[];
  channelId: string;
  /** Shown in the Android settings, so sound and vibration can be set per type. */
  channelName: string;
  /** Tone of the small icon circle and the header, as a hex color. */
  color: string;
  /** Name of the drawable written by `plugins/withNotificationIcons.js`. */
  smallIcon: string;
  /** Next to the app name in the notification header ("Todo · OwnManagement"). */
  subtitle: string;
};

export const TODO_CATEGORY = "todo-reminder";
export const HOUSEHOLD_CATEGORY = "household-reminder";
/** Household reminders late in the evening, without the "Heute Abend" button. */
export const HOUSEHOLD_LATE_CATEGORY = "household-reminder-late";
/** A single new episode, with the "Gesehen" button. */
export const WATCH_EPISODE_CATEGORY = "watch-episode";

/** Button ids. The same id can appear in several categories, the category tells the type. */
export const REMINDER_ACTIONS = {
  done: "reminder-done",
  evening: "reminder-evening",
  inFifteenMinutes: "reminder-in-15-min",
  inOneHour: "reminder-in-1-hour",
  tomorrow: "reminder-tomorrow",
  watched: "reminder-watched"
} as const;

/** From this time of day on "Heute Abend" makes no sense any more. */
const LATE_FROM_HOUR = 18;
const LATE_FROM_MINUTE = 30;
/** Time "Heute Abend" brings a household reminder back. */
export const EVENING_HOUR = 19;

// Colors come from the theme tokens (light tones), so the notification matches the app without new hex values.
export const NOTIFICATION_KINDS: Record<NotificationKindId, NotificationKind> = {
  household: {
    categoryIds: [HOUSEHOLD_CATEGORY, HOUSEHOLD_LATE_CATEGORY],
    channelId: "household-reminders",
    channelName: "Haushalt",
    color: baseTokens.light.success,
    smallIcon: "ic_notification_household",
    subtitle: "Haushalt"
  },
  todo: {
    categoryIds: [TODO_CATEGORY],
    channelId: "todo-reminders",
    channelName: "Todos",
    color: accentPresets.tinte.light.accent,
    smallIcon: "ic_notification_todo",
    subtitle: "Todo"
  },
  watchlist: {
    categoryIds: [WATCH_EPISODE_CATEGORY],
    channelId: "watchlist-releases",
    channelName: "Watchlist",
    color: baseTokens.light.tagPlumText,
    smallIcon: "ic_notification_watchlist",
    subtitle: "Watchlist"
  }
};

/** The type a notification category belongs to, null for categories without their own look (water). */
export function kindForCategory(categoryId: string | null | undefined): NotificationKindId | null {
  const entry = Object.entries(NOTIFICATION_KINDS).find(([, kind]) => categoryId && kind.categoryIds.includes(categoryId));
  return entry ? (entry[0] as NotificationKindId) : null;
}

/** Household reminders from 18:30 on use the late category, which has no "Heute Abend" button. */
export function householdCategoryFor(date: Date) {
  const minutes = date.getHours() * 60 + date.getMinutes();
  return minutes >= LATE_FROM_HOUR * 60 + LATE_FROM_MINUTE ? HOUSEHOLD_LATE_CATEGORY : HOUSEHOLD_CATEGORY;
}
