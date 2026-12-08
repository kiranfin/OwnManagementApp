import { HouseholdTask, PersonRef } from "../../types";
import { personName } from "../../utils/people";

/** Values of the "Zuständig" choice besides a member id. */
export const ASSIGN_BOTH = "both";
export const ASSIGN_ROTATE = "rotate";

/** The choice a routine stands on: both, abwechselnd, or the id of the one member it is assigned to. */
export function assignmentOf(task: Pick<HouseholdTask, "assignee" | "rotate">) {
  if (task.rotate) return ASSIGN_ROTATE;
  return task.assignee?.id ?? ASSIGN_BOTH;
}

/**
 * The backend fields for a choice. Abwechselnd needs someone to start with: `holderId` is the current assignee
 * of the routine, or the user for a new one.
 */
export function assignmentFields(assignment: string, holderId: string | undefined) {
  if (assignment === ASSIGN_BOTH) return { assigneeId: null, rotate: false };
  if (assignment === ASSIGN_ROTATE) return { assigneeId: holderId ?? null, rotate: true };
  return { assigneeId: assignment, rotate: false };
}

export type AssigneeLabel = {
  kind: "both" | "person" | "private" | "rotate";
  /** The person whose initials go in front, none for both and private. */
  person: PersonRef | null;
  text: string;
};

/** What the chip on a routine tile says: "Nur du", "Ihr beide", "Lea", "Du" or "Abwechselnd, jetzt Lea". */
export function assigneeLabel(task: Pick<HouseholdTask, "assignee" | "rotate" | "shared">, myId: string | undefined): AssigneeLabel {
  if (!task.shared) return { kind: "private", person: null, text: "Nur du" };

  const { assignee } = task;
  const who = assignee ? (assignee.id === myId ? "du" : assignee.displayName) : null;

  if (task.rotate) return { kind: "rotate", person: assignee, text: who ? `Abwechselnd, jetzt ${who}` : "Abwechselnd" };
  if (assignee) return { kind: "person", person: assignee, text: assignee.id === myId ? "Du" : assignee.displayName };
  return { kind: "both", person: null, text: "Ihr beide" };
}

/** Explains Abwechselnd under the choice, "Jetzt ist Lea dran." once someone holds the turn. */
export function rotationHint(holder: PersonRef | null, myId: string | undefined) {
  const base = "Nach dem Erledigen ist die andere Person dran.";
  return holder ? `${base} Jetzt ${holder.id === myId ? "bist du" : `ist ${personName(holder, myId)}`} dran.` : base;
}
