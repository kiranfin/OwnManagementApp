import { householdDueState } from "../../components/household/householdTask";
import { HouseholdTask } from "../../types";
import { isForMe } from "../../utils/people";
import { addDays } from "../../utils/todoDates";
import { householdCategoryFor } from "../notificationKinds";
import { buildDateRequest } from "./dateRequest";
import { householdDueId, householdSnoozeId } from "./reminderIds";
import { activeSnooze, Snoozes, snoozeKey } from "./snooze";

/**
 * Reminders planned per task: the due time and the following days at the same time. The scheduler plans again on every
 * app start and data change, so the window moves forward. Without opening the app for this many days the reminders stop.
 * Android allows about 500 pending alarms per app, far above tasks x days.
 */
export const HOUSEHOLD_REMINDER_DAYS = 7;

function parseHouseholdDueAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The due time if it is ahead, otherwise the next moment today or tomorrow with the due time of day. */
function firstReminderDate(due: Date, now: Date) {
  if (due > now) return due;
  const today = new Date(now);
  today.setHours(due.getHours(), due.getMinutes(), 0, 0);
  return today > now ? today : addDays(today, 1);
}

function reminderBody(task: HouseholdTask, userId: string | undefined, fireDate: Date) {
  const label = householdDueState(task, fireDate).label;
  return task.assignee?.id === userId ? `${label} · Du bist dran` : label;
}

/**
 * Daily reminders for routines that are for the user (assigned to them or to both), from the due time on until the
 * task is done. Done moves `nextDueAt` forward, the next plan then drops the old reminders. The body is worked out for
 * the day each one fires ("Heute fällig", "3 Tage drüber"). A snooze skips the reminders before it and adds one at its time.
 */
export function buildHouseholdRequests(tasks: HouseholdTask[], userId: string | undefined, snoozes: Snoozes, now = new Date()) {
  return tasks
    .filter((task) => isForMe(task, userId))
    .flatMap((task) => {
      const due = parseHouseholdDueAt(task.nextDueAt);
      if (!due) return [];

      const request = (date: Date, identifier: string) =>
        buildDateRequest({
          body: reminderBody(task, userId, date),
          categoryIdentifier: householdCategoryFor(date),
          data: { dueAt: task.nextDueAt ?? "", itemId: task.id, module: "household" },
          date,
          identifier,
          kind: "household",
          title: task.title
        });

      const until = activeSnooze(snoozes, snoozeKey("household", task.id), now, due);
      const first = firstReminderDate(due, now);
      const regular = Array.from({ length: HOUSEHOLD_REMINDER_DAYS }, (_, day) => addDays(first, day)).filter((date) => !until || date >= until);

      return [...regular.map((date) => request(date, householdDueId(task.id, date))), ...(until ? [request(until, householdSnoozeId(task.id))] : [])];
    });
}
