import { HouseholdTask } from "../../types";
import { buildDateRequest } from "./dateRequest";

function parseHouseholdDueAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildHouseholdRequests(tasks: HouseholdTask[]) {
  return tasks.flatMap((task) => {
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
