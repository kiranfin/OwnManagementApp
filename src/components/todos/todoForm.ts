import { CreateTodoInput, UpdateTodoInput } from "../../api/todos.api";
import { PriorityLane, Todo } from "../../types";
import { ParsedQuickTodo } from "../../utils/parseQuickTodo";
import { addDays, combineDateTime, localDateTimeWithOffset, toIsoDate, toTimeInput } from "../../utils/todoDates";
import { isMultiDay } from "../../utils/todoRange";

export type TodoDetailForm = {
  description: string;
  /** "YYYY-MM-DD" of the last day for a todo over several days, "" = ends on the start day. */
  endDate: string;
  /** "HH:MM" or "" for no end time. Without an end date it ends on the start day (or the next day if earlier than the start). */
  endTime: string;
  lane: PriorityLane;
  /** Minutes before start; null = notify at start; "off" = no notification at all. */
  reminderOffset: ReminderOffset;
  /** "YYYY-MM-DD" or "" for no date. */
  startDate: string;
  startTime: string;
  title: string;
};

export type ReminderOffset = number | null | "off";

export const REMINDER_OPTIONS: { label: string; value: ReminderOffset }[] = [
  { label: "Keine", value: "off" },
  { label: "Beim Start", value: null },
  { label: "5 Min. vorher", value: 5 },
  { label: "15 Min. vorher", value: 15 },
  { label: "30 Min. vorher", value: 30 },
  { label: "1 Std. vorher", value: 60 },
  { label: "1 Tag vorher", value: 1440 }
];

export function reminderLabel(offset: ReminderOffset) {
  return REMINDER_OPTIONS.find((option) => option.value === offset)?.label ?? `${offset} Min. vorher`;
}

export function emptyTodoForm(lane: PriorityLane): TodoDetailForm {
  return { description: "", endDate: "", endTime: "", lane, reminderOffset: null, startDate: "", startTime: "09:00", title: "" };
}

export function todoToForm(todo: Todo): TodoDetailForm {
  const start = todo.startAt ? new Date(todo.startAt) : null;
  const reminder = todo.reminderAt ? new Date(todo.reminderAt) : null;
  return {
    description: todo.description ?? "",
    endDate: todo.endAt && isMultiDay(todo) ? toIsoDate(new Date(todo.endAt)) : "",
    endTime: toTimeInput(todo.endAt),
    lane: todo.priorityLane,
    reminderOffset:
      todo.reminderEnabled === false ? "off" : start && reminder ? Math.round((start.getTime() - reminder.getTime()) / 60_000) : null,
    startDate: start ? toIsoDate(start) : "",
    startTime: toTimeInput(todo.startAt) || "09:00",
    title: todo.title
  };
}

/** Fills date, time and lane from a parsed quick-add title and strips those words from it. */
export function applyParsedTitle(form: TodoDetailForm, parsed: ParsedQuickTodo): TodoDetailForm {
  return {
    ...form,
    lane: parsed.lane ?? form.lane,
    startDate: parsed.date ? toIsoDate(parsed.date) : form.startDate,
    startTime: parsed.time ?? form.startTime,
    title: parsed.title || form.title
  };
}

/** Converts the form into the PATCH body (cleared fields become null). */
export function detailFormToUpdate(form: TodoDetailForm): UpdateTodoInput {
  const start = form.startDate ? combineDateTime(form.startDate, form.startTime || "09:00") : null;
  let end: Date | null = null;
  // An end date counts only if it is really after the start day; otherwise the todo ends on the start day.
  const endDay = form.endDate && form.endDate > form.startDate ? form.endDate : "";
  if (start && endDay) {
    end = combineDateTime(endDay, form.endTime || form.startTime || "09:00");
  } else if (start && form.endTime) {
    end = combineDateTime(form.startDate, form.endTime);
    if (end && end <= start) end = addDays(end, 1);
  }
  const offset = form.reminderOffset;
  const reminder = start && typeof offset === "number" ? new Date(start.getTime() - offset * 60_000) : null;

  return {
    description: form.description.trim() || null,
    endAt: end ? localDateTimeWithOffset(end) : null,
    priorityLane: form.lane,
    reminderAt: reminder ? localDateTimeWithOffset(reminder) : null,
    reminderEnabled: offset !== "off",
    startAt: start ? localDateTimeWithOffset(start) : null,
    title: form.title.trim()
  };
}

/** Converts the form into the POST body (empty fields are left out). */
export function detailFormToCreate(form: TodoDetailForm): CreateTodoInput {
  const update = detailFormToUpdate(form);
  return {
    description: update.description ?? undefined,
    endAt: update.endAt ?? undefined,
    priorityLane: form.lane,
    reminderAt: update.reminderAt ?? undefined,
    reminderEnabled: update.reminderEnabled,
    startAt: update.startAt ?? undefined,
    title: form.title.trim()
  };
}
