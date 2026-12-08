import { HouseholdTask } from "../../types";
import { isForMe } from "../../utils/people";
import { buildDateRequest } from "./dateRequest";

function parseHouseholdDueAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Reminders for routines that are for the user: assigned to them or to both, not those of the other person. */
export function buildHouseholdRequests(tasks: HouseholdTask[], userId: string | undefined) {
  return tasks.filter((task) => isForMe(task, userId)).flatMap((task) => {
    const date = parseHouseholdDueAt(task.nextDueAt);
    if (!date || date <= new Date()) return [];

    return [
      buildDateRequest({
        body: "Eine Haushaltsaufgabe ist fällig.",
        data: { itemId: task.id, module: "household" },
        date,
        identifier: `household-due-${task.id}`,
        title: task.title
      })
    ];
  });
}
