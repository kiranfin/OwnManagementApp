import { TagTone } from "../components/ui/Tag";
import { UniColor, UniFeedStatus, UniIliasLink, UniSuggestionLevel, UniToday } from "../types";
import { addDays, DAY_MS, dayDiff, formatDayLabel, isSameDay, startOfDay, toIsoDate } from "./todoDates";

const MINUTE_MS = 60_000;
const SHOW_MINUTES_UNTIL = 180;
const EXAM_PHASE_NO_LECTURE_DAYS = 7;
const EXAM_PHASE_EXAM_DAYS = 30;
const ILIAS_GO_URL = "https://ilias3.uni-stuttgart.de/go";
const SESSION_PREFIX = "sess:";

const TONE_OF_COLOR: Record<UniColor, TagTone> = {
  AMBER: "amber",
  BLUE: "blue",
  GREEN: "green",
  PLUM: "plum",
  RED: "red",
  STONE: "stone",
  TEAL: "teal"
};

/** Course color to the tag tone of the tile. */
export const uniTone = (color: UniColor): TagTone => TONE_OF_COLOR[color];

/** The saved feed in the list, C@MPUS before ILIAS. A feed of the same source is replaced. */
export function upsertFeed(feeds: UniFeedStatus[], feed: UniFeedStatus): UniFeedStatus[] {
  return [...feeds.filter((entry) => entry.source !== feed.source), feed].sort((a, b) => a.source.localeCompare(b.source));
}

/**
 * How far away a moment is, in the words of the Uni screens: "6 Tage", "morgen", "noch 9 Std.", "in 1 Std. 50 Min.".
 * Days count by calendar day, so 23:59 tomorrow is "morgen" even 30 hours before.
 */
export function countdownLabel(target: Date | string, now = new Date()): string {
  const remaining = new Date(target).getTime() - now.getTime();
  if (remaining <= 0) return "vorbei";

  const days = dayDiff(target, now);
  if (days >= 2) return `${days} Tage`;
  if (days === 1) return "morgen";

  const minutes = Math.max(1, Math.floor(remaining / MINUTE_MS));
  if (minutes < 60) return `in ${minutes} Min.`;

  const hours = Math.floor(minutes / 60);
  if (minutes >= SHOW_MINUTES_UNTIL) return `noch ${hours} Std.`;

  return minutes % 60 === 0 ? `in ${hours} Std.` : `in ${hours} Std. ${minutes % 60} Min.`;
}

/** Monday 00:00 of the week the date is in. */
export function startOfWeek(date: Date | string): Date {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() + 6) % 7));
}

/** The range the events request needs for one week: Monday 00:00 to the next Monday 00:00. */
export function weekRange(weekStart: Date): { from: string; to: string } {
  return { from: weekStart.toISOString(), to: addDays(weekStart, 7).toISOString() };
}

export type DayGroup<T> = { date: Date; items: T[]; key: string };

/** The seven days Monday to Sunday of a week, each with the entries that start on it (in the order given). */
export function groupByDay<T extends { startAt: string }>(entries: T[], weekStart: Date): DayGroup<T>[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    return { date, items: entries.filter((entry) => isSameDay(entry.startAt, date)), key: toIsoDate(date) };
  });
}

/** The ILIAS page of an object (`exc:4663205`), opened in the in-app browser. */
export function iliasUrl(objectKey: string): string {
  const [type, id] = objectKey.split(":");
  return `${ILIAS_GO_URL}/${type}/${id}`;
}

export type LinkSection = "auto" | "byUser" | "ignored" | "open";

/** Where an ILIAS object sits on the assign screen. */
export function sectionOf(link: UniIliasLink): LinkSection {
  if (link.ignored) return "ignored";
  if (!link.courseId) return "open";

  return link.assignedBy === "USER" ? "byUser" : "auto";
}

/** One row of the assign screen: an object, or all sessions that belong together. */
export type LinkGroup = {
  assignedBy: UniIliasLink["assignedBy"];
  count: number;
  courseId: string | null;
  ignored: boolean;
  key: string;
  label: string;
  links: UniIliasLink[];
  nextDueAt: string | null;
  objectKeys: string[];
  suggestedCourseId: string | null;
  suggestion: UniSuggestionLevel | null;
};

const earliest = (dates: (string | null)[]) =>
  dates.filter((date): date is string => date !== null).sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] ?? null;

function toGroup(links: UniIliasLink[], key: string): LinkGroup {
  const [first] = links;
  const label = links.length > 1 ? `${links.length} Sitzungen, zum Beispiel "${first.label}"` : first.label;

  return {
    assignedBy: first.assignedBy,
    count: links.reduce((sum, link) => sum + link.count, 0),
    courseId: first.courseId,
    ignored: first.ignored,
    key,
    label,
    links,
    nextDueAt: earliest(links.map((link) => link.nextDueAt)),
    objectKeys: links.map((link) => link.objectKey),
    suggestedCourseId: first.suggestedCourseId,
    suggestion: first.suggestion
  };
}

/**
 * Sorts the objects into the sections of the assign screen. The many sessions of one seminar are folded into one row
 * ("16 Sitzungen, zum Beispiel ...") when they share section, course and suggestion, everything else stays one row each.
 */
export function groupLinks(links: UniIliasLink[]): Record<LinkSection, LinkGroup[]> {
  const sections: Record<LinkSection, LinkGroup[]> = { auto: [], byUser: [], ignored: [], open: [] };
  const sessions = new Map<string, UniIliasLink[]>();

  for (const link of links) {
    const section = sectionOf(link);

    if (link.objectKey.startsWith(SESSION_PREFIX)) {
      const key = [section, link.courseId, link.suggestedCourseId, link.suggestion].join("|");
      sessions.set(key, [...(sessions.get(key) ?? []), link]);
    } else {
      sections[section].push(toGroup([link], link.objectKey));
    }
  }

  for (const [key, group] of sessions) sections[sectionOf(group[0])].push(toGroup(group, key));

  return sections;
}

/** "6 Einträge, nächster So, 20. Dez." under a row of the assign screen. */
export function linkSummary(group: Pick<LinkGroup, "count" | "nextDueAt">): string {
  const count = group.count === 1 ? "1 Eintrag" : `${group.count} Einträge`;
  return group.nextDueAt ? `${count}, nächster ${formatDayLabel(group.nextDueAt)}` : count;
}

/** The line under the chips of an open object: how sure the suggestion is, or how to find out. */
export function suggestionHint(suggestion: UniSuggestionLevel | null): string {
  if (suggestion === "SURE") return "Name oder Vorlesungszeit passt, wartet auf deine Bestätigung";
  if (suggestion === "GUESS") return "Geraten, bitte bestätigen";

  return "Kein Hinweis im ILIAS Eintrag. Tipp: In ILIAS öffnen zeigt den Kurs";
}

export type UniWidgetState = "deadline" | "exam" | "lecture" | "quiet";

/**
 * Which face the Heute widget shows. A deadline due today comes first, then a lecture day. The exam phase is when no
 * lecture comes in the next 7 days and an exam is within 30. Everything else is the quiet "next up" face.
 */
export function widgetState(today: Pick<UniToday, "deadlines" | "nextEvent" | "nextExam" | "todayEvents">, now = new Date()): UniWidgetState {
  if (today.deadlines.some((deadline) => isSameDay(deadline.dueAt, now))) return "deadline";
  if (today.todayEvents.some((event) => event.kind !== "EXAM")) return "lecture";

  const lectureSoon = today.nextEvent && new Date(today.nextEvent.startAt).getTime() - now.getTime() <= EXAM_PHASE_NO_LECTURE_DAYS * DAY_MS;
  const examSoon = today.nextExam && new Date(today.nextExam.startAt).getTime() - now.getTime() <= EXAM_PHASE_EXAM_DAYS * DAY_MS;

  return !lectureSoon && examSoon ? "exam" : "quiet";
}
