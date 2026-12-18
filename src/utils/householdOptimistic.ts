import { HouseholdTask, PersonRef } from "../types";

/**
 * The routine as it looks right after "Erledigt", before the backend answered: done now and due again tomorrow at the
 * same clock time. The real next date comes with the answer (it depends on the repeat rule); this placeholder only has
 * to make `householdDueState` say "Erledigt heute" at once.
 */
export function completedHouseholdTask(task: HouseholdTask, now: Date, by: PersonRef | null): HouseholdTask {
  const nextDue = new Date(now);
  nextDue.setDate(nextDue.getDate() + 1);
  const previousDue = task.nextDueAt ? new Date(task.nextDueAt) : null;
  if (previousDue && !Number.isNaN(previousDue.getTime())) nextDue.setHours(previousDue.getHours(), previousDue.getMinutes(), 0, 0);

  return {
    ...task,
    lastCompletedAt: now.toISOString(),
    lastCompletedBy: task.shared ? by ?? task.lastCompletedBy : task.lastCompletedBy,
    nextDueAt: nextDue.toISOString()
  };
}
