import { UniFeedStatus, UniReminder } from "../types";
import { dayDiff, formatClock, formatDayLabel } from "./todoDates";

const HOUR_MS = 3_600_000;
const DAY_HOURS = 24;
const SOURCE_NAME = { CAMPUS: "C@MPUS", ILIAS: "ILIAS" } as const;

export const uniSourceName = (source: UniFeedStatus["source"]) => SOURCE_NAME[source];

/** "9:40" today, "gestern 7:40", otherwise "Mo, 7. Dez. 7:40". */
export function stampLabel(value: string, now = new Date()): string {
  const clock = formatClock(value);
  const days = dayDiff(value, now);

  if (days === 0) return clock;
  if (days === -1) return `gestern ${clock}`;

  return `${formatDayLabel(value)} ${clock}`;
}

/** How long a feed has been failing: "gerade eben", "26 Std." or "3 Tage". `null` while it works. */
export function failingFor(feed: Pick<UniFeedStatus, "failingSince">, now = new Date()): string | null {
  if (!feed.failingSince) return null;

  const hours = Math.floor((now.getTime() - new Date(feed.failingSince).getTime()) / HOUR_MS);
  if (hours < 1) return "gerade eben";

  return hours >= 2 * DAY_HOURS ? `${Math.floor(hours / DAY_HOURS)} Tage` : `${hours} Std.`;
}

export type FeedLine = { failed: boolean; text: string };

/** The status line under a feed: "Stand 9:40, 114 Einträge", or what last worked while it fails. */
export function feedLine(feed: UniFeedStatus, now = new Date()): FeedLine {
  if (feed.failingSince) {
    return { failed: true, text: feed.lastSuccessAt ? `Letzter Erfolg ${stampLabel(feed.lastSuccessAt, now)}` : "Noch nie erfolgreich gelesen" };
  }

  if (!feed.lastSuccessAt) return { failed: false, text: "Noch nicht synchronisiert" };

  const count = feed.lastEventCount === null ? "" : `, ${feed.lastEventCount} ${feed.lastEventCount === 1 ? "Eintrag" : "Einträge"}`;
  return { failed: false, text: `Stand ${stampLabel(feed.lastSuccessAt, now)}${count}` };
}

export const REMINDER_OPTIONS: { hint: string; label: string; value: UniReminder }[] = [
  { hint: "Um 20 Uhr am Abend vor der Frist, egal wann sie ist", label: "Am Vorabend", value: "EVENING_BEFORE" },
  { hint: "24 Stunden vor der Frist", label: "1 Tag vorher", value: "DAY_BEFORE" },
  { hint: "3 Stunden vor der Frist", label: "3 Std. vorher", value: "THREE_HOURS" },
  { hint: "Keine Erinnerung, die Abgaben stehen trotzdem in den Todos", label: "Aus", value: "OFF" }
];
