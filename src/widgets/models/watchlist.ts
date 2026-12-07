import { WatchItem } from "../../types";
import { daysUntilRelease, nextEpisode, progressInfo, releaseCountdown } from "../../utils/watchlist";

export type ContinueRow = {
  /** Link to the cover, null without one or for an uploaded cover (those need the login and cannot be loaded here). */
  coverUrl: string | null;
  episodeId: string;
  /** "S2 E5". */
  episodeLabel: string;
  id: string;
  /** The episode came out today. */
  isNew: boolean;
  /** "12 von 24", empty when the progress is unknown. */
  progressText: string;
  /** 0 to 1. */
  ratio: number;
  title: string;
};

export type UpcomingRow = { id: string; label: string; title: string; when: string };

export type WatchlistWidgetView = {
  /** Series being watched whose next episode is out, new ones first. */
  continueRows: ContinueRow[];
  /** Releases and episodes that are not out yet, the soonest first. */
  upcomingRows: UpcomingRow[];
};

const isHttpCover = (url: string | null) => (url && /^https?:\/\//.test(url) ? url : null);

const isAhead = (date: string | null) => (daysUntilRelease(date) ?? 0) > 0;

function episodeRow(item: WatchItem): ContinueRow | null {
  const next = nextEpisode(item);
  if (!next) return null;
  const episodes = item.seasons.flatMap((season) => season.episodes);
  const watched = episodes.filter((episode) => episode.watched).length;
  return {
    coverUrl: isHttpCover(item.coverUrl),
    episodeId: next.episode.id,
    episodeLabel: `S${next.season.seasonNumber} E${next.episode.episodeNumber}`,
    id: item.id,
    isNew: daysUntilRelease(next.episode.releaseDate) === 0,
    progressText: `${watched} von ${episodes.length}`,
    ratio: Math.min(1, Math.max(0, progressInfo(item)?.ratio ?? 0)),
    title: item.title
  };
}

/** The next episode of a series being watched when it is not out yet. */
const aheadEpisode = (item: WatchItem) => {
  const next = item.status === "WATCHING" ? nextEpisode(item) : null;
  return next && isAhead(next.episode.releaseDate) ? next : null;
};

/** The day something still to come is released: the next episode of a series, or the entry itself when planned. */
function upcomingDate(item: WatchItem) {
  const ahead = aheadEpisode(item);
  if (ahead) return ahead.episode.releaseDate;
  return item.status === "PLANNED" && isAhead(item.releaseDate) ? item.releaseDate : null;
}

function upcomingRow(item: WatchItem, date: string): UpcomingRow {
  const ahead = aheadEpisode(item);
  const label = ahead ? `${item.title} E${ahead.episode.episodeNumber}` : item.mediaType === "MOVIE" ? `${item.title}, Film` : item.title;
  return { id: item.id, label, title: item.title, when: releaseCountdown(date) };
}

/**
 * What the Watchlist widget shows. "Weiter schauen" are the series being watched with an episode that is out, the
 * ones with a new episode today first. "Demnächst" are releases and episodes still to come.
 */
export function buildWatchlistWidgetView(items: WatchItem[]): WatchlistWidgetView {
  const continueRows = items
    .filter((item) => item.status === "WATCHING" && !aheadEpisode(item))
    .map(episodeRow)
    .filter((row): row is ContinueRow => row !== null)
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.title.localeCompare(b.title, "de"));

  const upcomingRows = items
    .map((item) => ({ date: upcomingDate(item), item }))
    .filter((entry): entry is { date: string; item: WatchItem } => entry.date !== null)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(({ date, item }) => upcomingRow(item, date));

  return { continueRows, upcomingRows };
}
