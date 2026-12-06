import { MediaType, WatchItem, WatchStatus } from "../types";

export type BadgeColors = {
  background: string;
  text: string;
};

export const mediaLabels: Record<MediaType, string> = {
  ANIME: "Anime",
  MOVIE: "Film",
  SERIES: "Serie"
};

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function isUpcoming(item: WatchItem) {
  if (!item.releaseDate) return false;
  return startOfDay(item.releaseDate).getTime() > startOfDay(new Date()).getTime();
}

export function getProgress(item: WatchItem) {
  const episodes = item.seasons.flatMap((season) => season.episodes);
  return {
    total: episodes.length,
    watched: episodes.filter((episode) => episode.watched).length
  };
}

/** First unwatched episode, going through the seasons in order. */
export function nextEpisode(item: WatchItem) {
  const seasons = [...item.seasons].sort((a, b) => a.seasonNumber - b.seasonNumber);

  for (const season of seasons) {
    const episodes = [...season.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
    const episode = episodes.find((entry) => !entry.watched);
    if (episode) return { episode, season, seasonTotal: episodes.length };
  }

  return null;
}

export function daysUntilRelease(value: string | null) {
  if (!value) return null;
  return Math.round((startOfDay(value).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

/** Beyond this many days a release is shown by its month instead of a day count. */
const FAR_RELEASE_DAYS = 60;

export function releaseCountdown(value: string | null) {
  const days = daysUntilRelease(value);
  if (days === null) return "";
  if (days <= 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days > FAR_RELEASE_DAYS && value) return new Date(value).toLocaleDateString("de-DE", { month: "long" });
  return `in ${days} Tagen`;
}

/** Watched episodes from the seasons, or the manual progress counter when there are no episodes. */
export function progressInfo(item: WatchItem) {
  const progress = getProgress(item);
  if (progress.total) return { label: `${progress.watched} / ${progress.total} Folgen`, ratio: progress.watched / progress.total };
  if (item.totalEpisodes) {
    const watched = item.progress ?? 0;
    return { label: `${watched} / ${item.totalEpisodes} Folgen`, ratio: watched / item.totalEpisodes };
  }
  return null;
}

export const statusLabels: Record<WatchStatus, string> = {
  COMPLETED: "Fertig",
  DROPPED: "Abbruch",
  PAUSED: "Pause",
  PLANNED: "Geplant",
  WATCHING: "Aktiv"
};

/** Status order in chips and forms. */
export const statusOptions: { label: string; value: WatchStatus }[] = (["PLANNED", "WATCHING", "COMPLETED", "PAUSED", "DROPPED"] as const).map(
  (value) => ({ label: statusLabels[value], value })
);

export const mediaOptions: { label: string; value: MediaType }[] = (["ANIME", "MOVIE", "SERIES"] as const).map((value) => ({
  label: mediaLabels[value],
  value
}));

/** Tone of the status pill on rows and in the detail sheet. */
export const statusTones: Record<WatchStatus, "accent" | "danger" | "success" | "warning"> = {
  COMPLETED: "success",
  DROPPED: "danger",
  PAUSED: "warning",
  PLANNED: "accent",
  WATCHING: "accent"
};

/** Long German date ("17. Dezember 2026"), empty when there is no date. */
export function formatDate(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);

  return date.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
}

/** Short German date ("17. Dez."), empty when there is no date. */
export function formatShortReleaseDate(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

/** Entries with a release date first (oldest first), the rest by title. */
export function sortItems(items: WatchItem[]) {
  return [...items].sort((a, b) => {
    if (a.releaseDate && b.releaseDate) return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
    if (a.releaseDate) return -1;
    if (b.releaseDate) return 1;
    return a.title.localeCompare(b.title);
  });
}

/** Whole number from a text input, undefined when it is empty or not a number. */
export function toNumber(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Date input (`YYYY-MM-DD`) from an API timestamp. */
export function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

/** API timestamp from a date input, undefined when it is empty or invalid. */
export function toApiDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("T")) return trimmed;

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}
