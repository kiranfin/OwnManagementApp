import * as Notifications from "expo-notifications";
import { notificationOwner } from "./requests/dateRequest";

/**
 * What each reminder this process planned looked like, by identifier. Lets a new plan skip the reminders that did
 * not change. Empty after a start, so the first plan of a process writes everything once.
 */
const planned = new Map<string, string>();

/** A text that is the same for the same reminder, so an unchanged one is recognized. */
export function requestFingerprint(request: Notifications.NotificationRequestInput) {
  return JSON.stringify(request, (_key, value: unknown) => (value instanceof Date ? value.toISOString() : value));
}

type Pending = Pick<Notifications.NotificationRequest, "content" | "identifier">;

export type SchedulePlan = { cancel: string[]; schedule: Notifications.NotificationRequestInput[] };

/**
 * Compares the wanted reminders with the pending ones. A pending reminder of the app that is no longer wanted is
 * cancelled. A wanted one is only (re)scheduled when it is not pending or when it changed since this process planned
 * it. Reminders of others (no owner tag) are never touched.
 */
export function planScheduleChanges(wanted: Notifications.NotificationRequestInput[], pending: Pending[], known: ReadonlyMap<string, string>): SchedulePlan {
  const own = pending.filter((request) => request.content.data?.owner === notificationOwner).map((request) => request.identifier);
  const pendingIds = new Set(own);
  const wantedIds = new Set(wanted.flatMap((request) => (request.identifier ? [request.identifier] : [])));

  const schedule = wanted.filter((request) => {
    if (!request.identifier || !pendingIds.has(request.identifier)) return true;
    return known.get(request.identifier) !== requestFingerprint(request);
  });
  const replaced = schedule.flatMap((request) => (request.identifier && pendingIds.has(request.identifier) ? [request.identifier] : []));
  const cancel = [...own.filter((id) => !wantedIds.has(id)), ...replaced];
  return { cancel, schedule };
}

/** One plan at a time: two overlapping runs would cancel what the other just scheduled. */
let queue: Promise<unknown> = Promise.resolve();

async function applyPlan(wanted: Notifications.NotificationRequestInput[]) {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const { cancel, schedule } = planScheduleChanges(wanted, pending, planned);

  await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  cancel.forEach((id) => planned.delete(id));
  await Promise.all(
    schedule.map(async (request) => {
      const id = await Notifications.scheduleNotificationAsync(request);
      planned.set(id, requestFingerprint(request));
    })
  );
}

/**
 * Brings the pending reminders of the app in line with `wanted` while touching as few as possible. Each native call
 * writes an alarm and a saved copy, so replanning everything on every data change cost time and battery.
 */
export function syncScheduledNotifications(wanted: Notifications.NotificationRequestInput[]) {
  const run = queue.then(() => applyPlan(wanted));
  // The queue must go on after a failed run, the caller of this run still gets the error.
  queue = run.catch(() => undefined);
  return run;
}
