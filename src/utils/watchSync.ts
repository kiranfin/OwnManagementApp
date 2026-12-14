import { WatchItem } from "../types";
import { dayDiff, formatClock, formatDayLabel, formatWeekday } from "./todoDates";

/** The backend refuses a second manual sync of the same entry within this time. */
export const SYNC_COOLDOWN_MS = 60_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const WEEK_DAYS = 7;

/** An entry is linked once it knows its database entry. */
export function isLinked(item: Pick<WatchItem, "externalId">): boolean {
  return Boolean(item.externalId);
}

/** "Folge 7 · Do", "Folge 7 · Heute", "Staffel 2, Folge 7 · Sa, 20. Dez". Null when nothing is announced or the day is past. */
export function nextEpisodeText(item: Pick<WatchItem, "nextEpisodeAt" | "nextEpisodeLabel">, now = new Date()): string | null {
  if (!item.nextEpisodeAt || !item.nextEpisodeLabel) return null;
  const diff = dayDiff(item.nextEpisodeAt, now);
  if (diff < 0) return null;
  if (diff === 0) return `${item.nextEpisodeLabel} · Heute`;
  if (diff === 1) return `${item.nextEpisodeLabel} · Morgen`;

  return `${item.nextEpisodeLabel} · ${diff < WEEK_DAYS ? formatWeekday(item.nextEpisodeAt) : formatDayLabel(item.nextEpisodeAt)}`;
}

/** Same as `nextEpisodeText` plus the air time when the source knows it ("Folge 7 · Do, 20:15"). */
export function nextEpisodeTextWithTime(item: Pick<WatchItem, "nextEpisodeAt" | "nextEpisodeLabel">, now = new Date()): string | null {
  const text = nextEpisodeText(item, now);
  if (!text || !item.nextEpisodeAt) return text;
  const time = formatClock(item.nextEpisodeAt);

  return time === "00:00" || time === "01:00" ? text : `${text}, ${time}`;
}

/** "Stand: vor 3 Std." for the detail view. Null when the entry was never synced. */
export function syncStatusText(item: Pick<WatchItem, "syncedAt">, now = new Date()): string | null {
  if (!item.syncedAt) return null;
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(item.syncedAt).getTime()) / MINUTE_MS));
  if (minutes < 1) return "Stand: gerade eben";
  if (minutes < 60) return `Stand: vor ${minutes} Min.`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Stand: vor ${hours} Std.`;
  const days = Math.floor(hours / 24);

  return `Stand: vor ${days} ${days === 1 ? "Tag" : "Tagen"}`;
}

/** False within a minute after the last sync, so the button is not offered for a request the backend would refuse. */
export function canSyncNow(item: Pick<WatchItem, "syncedAt">, now = new Date()): boolean {
  return !item.syncedAt || now.getTime() - new Date(item.syncedAt).getTime() >= SYNC_COOLDOWN_MS;
}

/** True when the last sync is older than a day, a hint for the detail view that the source may be unreachable. */
export function isSyncStale(item: Pick<WatchItem, "autoSync" | "syncedAt">, now = new Date()): boolean {
  return Boolean(item.autoSync && item.syncedAt && now.getTime() - new Date(item.syncedAt).getTime() > 24 * HOUR_MS);
}
