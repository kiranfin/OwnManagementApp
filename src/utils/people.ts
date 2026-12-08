import { HouseholdTask, PersonRef } from "../types";

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** "dir" for the signed in user, otherwise the name. Meant for the end of a sentence ("von dir", "von Lea"). */
export function personName(person: PersonRef, myId: string | undefined) {
  return person.id === myId ? "dir" : person.displayName;
}

/** One or two capital letters for the small round marker on shared entries ("Lea" gives "L"). */
export function personInitials(person: PersonRef) {
  const letters = person.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase());
  return letters.join("") || "?";
}

/** "heute", "gestern", "vor 3 Tagen", then the date. */
export function relativeDayLabel(value: string, now: Date = new Date()) {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(value))) / DAY_MS);
  if (days <= 0) return "heute";
  if (days === 1) return "gestern";
  if (days < WEEK_DAYS) return `vor ${days} Tagen`;
  return new Date(value).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
}

/** "gestern, 18:42" or "29. Nov., 10:05", for the history of a routine. */
export function completionTimeText(value: string, now: Date = new Date()) {
  const at = new Date(value);
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  const day = days <= 0 ? "heute" : days === 1 ? "gestern" : at.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  const time = `${`${at.getHours()}`.padStart(2, "0")}:${`${at.getMinutes()}`.padStart(2, "0")}`;
  return `${day}, ${time}`;
}

/** "Erledigt von Lea, gestern", or null while nobody finished it. Own completions read "von dir". */
export function completedByText(task: Pick<HouseholdTask, "lastCompletedAt" | "lastCompletedBy">, myId: string | undefined, now?: Date) {
  if (!task.lastCompletedBy || !task.lastCompletedAt) return null;
  return `Erledigt von ${personName(task.lastCompletedBy, myId)}, ${relativeDayLabel(task.lastCompletedAt, now)}`;
}

/** True when the routine is for the signed in user: assigned to them or to both. */
export function isForMe(task: Pick<HouseholdTask, "assignee">, myId: string | undefined) {
  return task.assignee === null || task.assignee.id === myId;
}
