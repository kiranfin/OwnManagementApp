import { useEffect, useState } from "react";
import { CreateTodoInput } from "../../api/todos.api";
import { PriorityLane, Todo } from "../../types";
import { addDays, isSameDay, toIsoDate } from "../../utils/todoDates";
import { repeatLabel } from "./recurrence";
import { detailFormToCreate, quickTodoForm } from "./todoForm";

/** "Dienstag, 12. Januar", the title of one day. */
export function dayTitle(day: Date) {
  return day.toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });
}

function relativeLabel(day: Date) {
  const today = new Date();
  if (isSameDay(day, today)) return "Heute";
  if (isSameDay(day, addDays(today, 1))) return "Morgen";
  if (isSameDay(day, addDays(today, -1))) return "Gestern";
  return null;
}

/** "Heute, 3 Todos, 1 erledigt" for the todos of one day. */
export function daySummary(day: Date, todos: Todo[]) {
  const doneCount = todos.filter((todo) => todo.status === "DONE").length;
  // With a match on that day not everything in the list is a todo.
  const noun = todos.some((todo) => todo.source === "tischtennis") ? ["Eintrag", "Einträge"] : ["Todo", "Todos"];
  const countLabel = `${todos.length} ${noun[todos.length === 1 ? 0 : 1]}`;
  return [relativeLabel(day), countLabel, doneCount ? `${doneCount} erledigt` : null].filter(Boolean).join(", ");
}

/**
 * The quick-add line of one day. Time ("14 Uhr"), lane ("#side") and repeat words ("jeden Montag") typed into the line are
 * picked up, the day always stays the one it was opened for. A fresh day starts with an empty line.
 */
export function useDayQuickAdd(day: Date | null, defaultLane: PriorityLane, onCreate: (input: CreateTodoInput, onCreated: () => void) => void, visible = true) {
  const [draft, setDraft] = useState("");
  const dayTime = day?.getTime();

  useEffect(() => {
    if (visible) setDraft("");
  }, [visible, dayTime]);

  const form = day && draft.trim() ? { ...quickTodoForm(draft, defaultLane), startDate: toIsoDate(day) } : null;

  return {
    add: () => {
      if (form) onCreate(detailFormToCreate(form), () => setDraft(""));
    },
    canAdd: form !== null,
    draft,
    /** How the typed line would repeat, for the hint above it. */
    repeatHint: form?.repeat.type ? repeatLabel(form.repeat, form.startDate) : null,
    setDraft
  };
}
