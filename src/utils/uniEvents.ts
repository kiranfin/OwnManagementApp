import { UniEvent, UniFeedStatus } from "../types";
import { kindLabel, NO_COURSE_TILE } from "./uniCourses";
import { addDays, formatClock } from "./todoDates";
import { stampLabel } from "./uniFeeds";

const SUMMER_FIRST_MONTH = 4;
const WINTER_FIRST_MONTH = 10;

/** The tile of a date: its course, or a gray question mark while the date has no course. */
export const eventTile = (event: Pick<UniEvent, "abbreviation" | "color">) =>
  event.abbreviation && event.color ? { abbreviation: event.abbreviation, color: event.color } : NO_COURSE_TILE;

/** "Seminar, V 57.06, "Übung 02"": kind (with the group), room and the ILIAS topic of the day. */
export function eventSubtitle(event: UniEvent): string {
  const kind = event.groupName ? `${kindLabel(event.kind)} ${event.groupName}` : kindLabel(event.kind);
  const parts = [kind, event.location, event.topic ? `"${event.topic}"` : null, event.possibleDeadline ? "mögliche Frist" : null];

  return parts.filter(Boolean).join(", ");
}

/** The start and the end of a date as the two clock lines at the right of its row. */
export const eventTimes = (event: Pick<UniEvent, "endAt" | "startAt">) => ({ from: formatClock(event.startAt), to: formatClock(event.endAt) });

/** "14. bis 20. Dez." or "28. Dez. bis 3. Jan." */
export function weekLabel(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const month = (date: Date) => `${date.toLocaleDateString("de-DE", { month: "short" }).replace(/\.$/, "")}.`;

  if (weekStart.getMonth() === end.getMonth()) return `${weekStart.getDate()}. bis ${end.getDate()}. ${month(end)}`;

  return `${weekStart.getDate()}. ${month(weekStart)} bis ${end.getDate()}. ${month(end)}`;
}

/** "WS 26/27" from October to March, "SS 27" from April to September (Uni Stuttgart). */
export function semesterLabel(now = new Date()): string {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const short = (value: number) => `${value}`.slice(-2);

  if (month >= SUMMER_FIRST_MONTH && month < WINTER_FIRST_MONTH) return `SS ${short(year)}`;

  const start = month >= WINTER_FIRST_MONTH ? year : year - 1;
  return `WS ${short(start)}/${short(start + 1)}`;
}

/** "Stand 9:40": the oldest successful read of the feeds, so the line never looks fresher than it is. */
export function standLabel(feeds: UniFeedStatus[], now = new Date()): string {
  const reads = feeds.flatMap((feed) => (feed.lastSuccessAt ? [feed.lastSuccessAt] : []));
  if (reads.length < feeds.length || !reads.length) return "Noch nicht synchronisiert";

  const oldest = reads.sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  return `Stand ${stampLabel(oldest, now)}`;
}
