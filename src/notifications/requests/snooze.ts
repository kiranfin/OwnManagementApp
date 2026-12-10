/** Snoozed reminders by key `<module>:<itemId>`, value is the ISO time the reminder comes back. */
export type Snoozes = Record<string, string>;

/** Key of the water reminder, which has no item. */
export const WATER_SNOOZE_KEY = "health:water";
/** Identifier of the planned water snooze reminder. */
export const WATER_SNOOZE_ID = "health-water-snooze";

export function snoozeKey(module: string, itemId: string) {
  return `${module}:${itemId}`;
}

/**
 * The time a snoozed reminder comes back, or null when there is none to honor. A snooze is ignored once it has passed,
 * and when the item moved on after it (done, moved to tomorrow): `dueAt` is the item's own reminder time and must not
 * be later than the snooze, a snooze can only be set after the item's reminder had fired.
 */
export function activeSnooze(snoozes: Snoozes, key: string, now: Date, dueAt?: Date) {
  const value = snoozes[key];
  if (!value) return null;
  const until = new Date(value);
  if (Number.isNaN(until.getTime()) || until <= now) return null;
  return dueAt && dueAt > until ? null : until;
}
