import { RecurrenceInput } from "../../api/todos.api";
import { RecurrenceType, Todo } from "../../types";
import { combineDateTime, localDateTimeWithOffset, parseIsoDate, toIsoDate } from "../../utils/todoDates";

/** The repeat rule as the form edits it. `type` null means "Nie". */
export type RepeatRule = {
  /** Days for CUSTOM_INTERVAL. */
  interval: number;
  type: RecurrenceType | null;
  /** "YYYY-MM-DD" of the last day, "" = no end. */
  until: string;
  /** 1 = Monday to 7 = Sunday, only for WEEKLY. Empty = every 7 days. */
  weekdays: number[];
};

export const NO_REPEAT: RepeatRule = { interval: 2, type: null, until: "", weekdays: [] };

export const REPEAT_TYPE_OPTIONS: { label: string; value: RecurrenceType | null }[] = [
  { label: "Nie", value: null },
  { label: "Täglich", value: "DAILY" },
  { label: "Wöchentlich", value: "WEEKLY" },
  { label: "Monatlich", value: "MONTHLY" },
  { label: "Jährlich", value: "YEARLY" },
  { label: "Alle n Tage", value: "CUSTOM_INTERVAL" }
];

export const WEEKDAY_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MAX_INTERVAL = 365;
/** The last day of a series ends at this time, so a todo on that day still happens. */
const UNTIL_TIME = "23:59";

/** The rule of a stored todo ("Nie" for todos that do not repeat). */
export function ruleFromTodo(todo: Pick<Todo, "recurrenceInterval" | "recurrenceType" | "recurrenceUntil" | "recurrenceWeekdays">): RepeatRule {
  if (!todo.recurrenceType) return NO_REPEAT;

  return {
    interval: todo.recurrenceInterval ?? NO_REPEAT.interval,
    type: todo.recurrenceType,
    until: todo.recurrenceUntil ? toIsoDate(new Date(todo.recurrenceUntil)) : "",
    weekdays: [...(todo.recurrenceWeekdays ?? [])].sort((a, b) => a - b)
  };
}

/** Switches the type and keeps what still applies (an interval stays, weekdays only for weekly). */
export function withRepeatType(rule: RepeatRule, type: RecurrenceType | null): RepeatRule {
  return { ...rule, type, until: type ? rule.until : "", weekdays: type === "WEEKLY" ? rule.weekdays : [] };
}

/** Adds or removes a weekday (1 to 7) of a weekly rule. A weekly rule keeps at least one day. */
export function toggleWeekday(rule: RepeatRule, weekday: number): RepeatRule {
  const has = rule.weekdays.includes(weekday);
  if (has && rule.weekdays.length === 1) return rule;

  const weekdays = has ? rule.weekdays.filter((day) => day !== weekday) : [...rule.weekdays, weekday];

  return { ...rule, weekdays: weekdays.sort((a, b) => a - b) };
}

/** Weekday of an "YYYY-MM-DD" day, 1 = Monday to 7 = Sunday. Null for an empty or broken date. */
export function weekdayOfIsoDate(isoDate: string): number | null {
  const date = parseIsoDate(isoDate);
  if (!date) return null;

  return date.getDay() === 0 ? 7 : date.getDay();
}

/** The interval clamped to what the backend accepts. */
export function clampInterval(value: number): number {
  return Math.min(Math.max(Math.round(value) || 1, 1), MAX_INTERVAL);
}

/** Why the rule cannot be saved (it needs a start date and an end after the start), null when it is fine. */
export function repeatProblem(rule: RepeatRule, startDate: string): string | null {
  if (!rule.type) return null;
  if (!startDate) return "Zum Wiederholen braucht das Todo ein Datum.";
  if (rule.until && rule.until < startDate) return "Das Ende liegt vor dem Start.";

  return null;
}

type RepeatFields = Required<Pick<RecurrenceInput, "recurrenceInterval" | "recurrenceType" | "recurrenceUntil" | "recurrenceWeekdays">>;

/** The fields of a PATCH. "Nie" sends nulls so an existing series stops. */
export function ruleToUpdate(rule: RepeatRule): RepeatFields {
  if (!rule.type) return { recurrenceInterval: null, recurrenceType: null, recurrenceUntil: null, recurrenceWeekdays: [] };

  return {
    recurrenceInterval: rule.type === "CUSTOM_INTERVAL" ? clampInterval(rule.interval) : null,
    recurrenceType: rule.type,
    recurrenceUntil: untilToIso(rule.until),
    recurrenceWeekdays: rule.type === "WEEKLY" ? rule.weekdays : []
  };
}

/** The fields of a POST. Unset fields are left out. */
export function ruleToCreate(rule: RepeatRule): { recurrenceInterval?: number; recurrenceType?: RecurrenceType; recurrenceUntil?: string; recurrenceWeekdays?: number[] } {
  if (!rule.type) return {};
  const update = ruleToUpdate(rule);

  return {
    ...(update.recurrenceInterval ? { recurrenceInterval: update.recurrenceInterval } : {}),
    recurrenceType: rule.type,
    ...(update.recurrenceUntil ? { recurrenceUntil: update.recurrenceUntil } : {}),
    ...(update.recurrenceWeekdays.length ? { recurrenceWeekdays: update.recurrenceWeekdays } : {})
  };
}

function untilToIso(until: string): string | null {
  const date = until ? combineDateTime(until, UNTIL_TIME) : null;

  return date ? localDateTimeWithOffset(date) : null;
}

function weekdayList(weekdays: number[]): string {
  const names = weekdays.map((day) => WEEKDAY_SHORT[day - 1]);

  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`;
}

/** Short German description of the rule, e.g. "Jeden Mo und Do", "Jeden Monat am 1.". `startDate` ("YYYY-MM-DD") names the day of monthly and yearly rules. */
export function repeatLabel(rule: RepeatRule, startDate = ""): string {
  const start = startDate ? parseIsoDate(startDate) : null;
  const until = rule.until ? parseIsoDate(rule.until) : null;
  const suffix = until ? `, bis ${until.getDate()}.${until.getMonth() + 1}.${until.getFullYear()}` : "";

  return `${repeatBase(rule, start)}${suffix}`;
}

function repeatBase(rule: RepeatRule, start: Date | null): string {
  switch (rule.type) {
    case null:
      return "Nie";
    case "DAILY":
      return "Jeden Tag";
    case "WEEKLY":
      return rule.weekdays.length ? `Jeden ${weekdayList(rule.weekdays)}` : "Jede Woche";
    case "MONTHLY":
      return start ? `Jeden Monat am ${start.getDate()}.` : "Jeden Monat";
    case "YEARLY":
      return start ? `Jedes Jahr am ${start.getDate()}. ${MONTH_NAMES[start.getMonth()]}` : "Jedes Jahr";
    case "CUSTOM_INTERVAL":
      return rule.interval === 1 ? "Jeden Tag" : `Alle ${rule.interval} Tage`;
  }
}

/** True when a todo repeats. */
export function isRepeating(todo: Pick<Todo, "recurrenceType">): boolean {
  return Boolean(todo.recurrenceType);
}
