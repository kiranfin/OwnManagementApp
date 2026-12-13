import { PriorityLane, RecurrenceType } from "../types";
import { addDays, formatClock, formatDayLabel, startOfDay, upcomingWeekend } from "./todoDates";

/** A repeat rule found in the line ("täglich", "jeden Montag und Donnerstag", "alle 3 Tage"). */
export type QuickRepeat = {
  /** Days of a CUSTOM_INTERVAL rule. */
  interval: number | null;
  type: RecurrenceType;
  /** 1 = Monday to 7 = Sunday, only for WEEKLY. */
  weekdays: number[];
};

export type ParsedQuickTodo = {
  /** Day the todo is planned for (local midnight), or null when no date was recognized. */
  date: Date | null;
  lane: PriorityLane | null;
  repeat: QuickRepeat | null;
  /** "HH:MM" or null. */
  time: string | null;
  title: string;
};

const WEEKDAYS = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];

const WEEKDAY_NAMES = "montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag";
/** 1 = Monday to 7 = Sunday. */
const weekdayNumber = (name: string) => WEEKDAY_NAMES.split("|").indexOf(name.toLowerCase()) + 1;
const MAX_QUICK_INTERVAL = 365;

const REPEAT_RULES: { pattern: RegExp; resolve: (match: RegExpMatchArray) => QuickRepeat | null }[] = [
  {
    pattern: new RegExp(`(?:^|\\s)jeden\\s+((?:${WEEKDAY_NAMES})(?:\\s*(?:,|und)\\s*(?:${WEEKDAY_NAMES}))*)(?=\\s|$)`, "i"),
    resolve: (match) => ({
      interval: null,
      type: "WEEKLY",
      weekdays: [...new Set((match[1].match(new RegExp(WEEKDAY_NAMES, "gi")) ?? []).map(weekdayNumber))].sort((a, b) => a - b)
    })
  },
  { pattern: /(?:^|\s)(?:täglich|jeden\s+tag)(?=\s|$)/i, resolve: () => ({ interval: null, type: "DAILY", weekdays: [] }) },
  { pattern: /(?:^|\s)(?:wöchentlich|jede\s+woche)(?=\s|$)/i, resolve: () => ({ interval: null, type: "WEEKLY", weekdays: [] }) },
  { pattern: /(?:^|\s)(?:monatlich|jeden\s+monat)(?=\s|$)/i, resolve: () => ({ interval: null, type: "MONTHLY", weekdays: [] }) },
  { pattern: /(?:^|\s)(?:jährlich|jedes\s+jahr)(?=\s|$)/i, resolve: () => ({ interval: null, type: "YEARLY", weekdays: [] }) },
  {
    pattern: /(?:^|\s)alle\s+(\d{1,3})\s+tage(?=\s|$)/i,
    resolve: (match) => {
      const interval = Number(match[1]);
      return interval >= 1 && interval <= MAX_QUICK_INTERVAL ? { interval, type: "CUSTOM_INTERVAL", weekdays: [] } : null;
    }
  }
];

const LANE_TAGS: Record<string, PriorityLane> = {
  haupt: "MAIN",
  main: "MAIN",
  side: "SIDE",
  uni: "UNI_WORK",
  work: "UNI_WORK"
};

type Rule = { pattern: RegExp; resolve: (match: RegExpMatchArray, now: Date) => Date | null };

const DATE_RULES: Rule[] = [
  // `\b` does not work in front of umlauts (they are not ASCII word characters), so anchor on whitespace.
  { pattern: /(?:^|\s)übermorgen(?=\s|$)/i, resolve: (_m, now) => addDays(startOfDay(now), 2) },
  { pattern: /\bmorgen\b/i, resolve: (_m, now) => addDays(startOfDay(now), 1) },
  { pattern: /\bheute\b/i, resolve: (_m, now) => startOfDay(now) },
  { pattern: /\b(?:am\s+|diese[sm]?\s+)?wochenende\b/i, resolve: (_m, now) => upcomingWeekend(now) },
  { pattern: /\bnächste\s+woche\b/i, resolve: (_m, now) => addDays(startOfDay(now), ((8 - now.getDay()) % 7) || 7) },
  {
    pattern: /\b(?:am\s+|nächsten\s+)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)\b/i,
    resolve: (match, now) => {
      const target = WEEKDAYS.indexOf(match[1].toLowerCase());
      const diff = (target - now.getDay() + 7) % 7 || 7;
      return addDays(startOfDay(now), diff);
    }
  },
  {
    pattern: /\b(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s|$)/,
    resolve: (match, now) => {
      const day = Number(match[1]);
      const month = Number(match[2]) - 1;
      let year = match[3] ? Number(match[3]) : now.getFullYear();
      if (year < 100) year += 2000;
      const date = new Date(year, month, day);
      if (date.getMonth() !== month) return null;
      if (!match[3] && date < startOfDay(now)) date.setFullYear(year + 1);
      return date;
    }
  }
];

const TIME_RULES: RegExp[] = [
  /\b(?:um\s+)?(\d{1,2}):(\d{2})(?:\s*uhr)?\b/i,
  /\b(?:um\s+)?(\d{1,2})\s*uhr\b/i,
  /\bum\s+(\d{1,2})\b/i
];

function collapse(text: string) {
  return text.replace(/\s{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
}

/** A repeating todo without a date starts today, or on the first listed weekday for "jeden Montag". */
function firstRepeatDay(repeat: QuickRepeat, now: Date) {
  const today = startOfDay(now);
  if (!repeat.weekdays.length) return today;

  const weekday = today.getDay() === 0 ? 7 : today.getDay();
  const offsets = repeat.weekdays.map((day) => (day - weekday + 7) % 7);

  return addDays(today, Math.min(...offsets));
}

/**
 * Pulls a date ("heute", "morgen", "Freitag", "12.11."), a time ("14 Uhr", "um 9", "14:30")
 * a lane tag ("#side", "#uni") and a repeat rule ("täglich", "jeden Montag", "alle 3 Tage") out of a quick-add line and returns the remaining title.
 */
export function parseQuickTodo(input: string, now = new Date()): ParsedQuickTodo {
  let rest = ` ${input} `;
  let date: Date | null = null;
  let time: string | null = null;
  let lane: PriorityLane | null = null;
  let repeat: QuickRepeat | null = null;

  rest = rest.replace(/#(\w+)/g, (token, tag: string) => {
    const match = LANE_TAGS[tag.toLowerCase()];
    if (!match || lane) return token;
    lane = match;
    return " ";
  });

  // Before the dates, so "jeden Montag" is a repeat rule and not the date "Montag".
  for (const rule of REPEAT_RULES) {
    const match = rest.match(rule.pattern);
    const resolved = match && rule.resolve(match);
    if (!match || !resolved) continue;
    repeat = resolved;
    rest = rest.replace(match[0], " ");
    break;
  }

  for (const rule of DATE_RULES) {
    const match = rest.match(rule.pattern);
    if (!match) continue;
    const resolved = rule.resolve(match, now);
    if (!resolved) continue;
    date = resolved;
    rest = rest.replace(match[0], " ");
    break;
  }

  for (const pattern of TIME_RULES) {
    const match = rest.match(pattern);
    if (!match) continue;
    const hours = Number(match[1]);
    const minutes = Number(match[2] ?? "0");
    if (hours > 23 || minutes > 59) continue;
    time = `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
    rest = rest.replace(match[0], " ");
    break;
  }

  if (repeat && !date) date = firstRepeatDay(repeat, now);
  if (time && !date) date = startOfDay(now);

  return { date, lane, repeat, time, title: collapse(rest) };
}

/** Human label for a parsed date/time, e.g. "Morgen, 14:00" or "Fr, 13. Nov". */
export function describeQuickDate(date: Date, time: string | null, now = new Date()) {
  const diff = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / 86_400_000);
  const day = diff === 0 ? "Heute" : diff === 1 ? "Morgen" : diff === 2 ? "Übermorgen" : formatDayLabel(date);
  if (!time) return day;
  const withTime = new Date(date);
  const [hours, minutes] = time.split(":").map(Number);
  withTime.setHours(hours, minutes, 0, 0);
  return `${day}, ${formatClock(withTime)}`;
}
