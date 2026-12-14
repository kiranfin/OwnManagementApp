import { WatchEpisode, WatchItem, WatchSeason } from "../../types";
import { combineDateTime, normalizeTime } from "../../utils/todoDates";
import { WATCH_EPISODE_CATEGORY } from "../notificationKinds";
import { buildDateRequest } from "./dateRequest";

/**
 * Shares the iOS budget of 64 pending notifications with todos, household and the 30 birthdays,
 * so only the nearest releases are scheduled. The scheduler re-runs on every app start and data change,
 * so later ones get scheduled as they come closer.
 */
export const MAX_WATCH_NOTIFICATIONS = 15;

const DEFAULT_WATCH_TIME = "18:00";

type EpisodeRelease = { episode: WatchEpisode; season: WatchSeason };

/** Everything of one item that comes out on the same calendar day. */
type ReleaseDay = {
  day: string;
  episodes: EpisodeRelease[];
  /** Seasons without dated episodes that start on this day. */
  seasons: WatchSeason[];
  /** The item itself starts on this day (films, or series without seasons). */
  itemStart: boolean;
};

/** Release dates are stored as UTC midnight of the calendar day, so the day is the date part. */
function releaseDay(value: string | null) {
  return value ? value.slice(0, 10) : null;
}

function emptyDay(day: string): ReleaseDay {
  return { day, episodes: [], itemStart: false, seasons: [] };
}

function collectReleaseDays(item: WatchItem) {
  const days = new Map<string, ReleaseDay>();
  const dayOf = (day: string) => {
    const existing = days.get(day) ?? emptyDay(day);
    days.set(day, existing);
    return existing;
  };

  for (const season of item.seasons) {
    const datedEpisodes = season.episodes.filter((episode) => releaseDay(episode.releaseDate));

    for (const episode of datedEpisodes) {
      const day = releaseDay(episode.releaseDate);
      if (day && !episode.watched) dayOf(day).episodes.push({ episode, season });
    }

    const seasonDay = releaseDay(season.releaseDate);
    if (seasonDay && datedEpisodes.length === 0) dayOf(seasonDay).seasons.push(season);
  }

  const itemDay = releaseDay(item.releaseDate);
  if (itemDay && item.seasons.length === 0) dayOf(itemDay).itemStart = true;

  return [...days.values()];
}

function episodeLabel({ episode, season }: EpisodeRelease) {
  return `S${season.seasonNumber} E${episode.episodeNumber}`;
}

function startBody(item: WatchItem) {
  return item.platform ? `Auf ${item.platform}.` : "Heute ist es so weit.";
}

type ReleaseTexts = {
  body: string;
  /** Set for one new episode: the notification gets the "Gesehen" button for it. */
  episodeId?: string;
  title: string;
};

/** Texts for one item and day. Episodes win over a season start, which wins over the item start. */
function releaseTexts(item: WatchItem, release: ReleaseDay): ReleaseTexts {
  const episodes = [...release.episodes].sort(
    (a, b) => a.season.seasonNumber - b.season.seasonNumber || a.episode.episodeNumber - b.episode.episodeNumber
  );

  if (episodes.length === 1) {
    const [{ episode, season }] = episodes;
    const label = `Staffel ${season.seasonNumber}, Folge ${episode.episodeNumber} ist da`;
    return { body: episode.title ? `${label}: ${episode.title}` : label, episodeId: episode.id, title: `Neue Folge von ${item.title}` };
  }

  if (episodes.length > 1) {
    return { body: episodes.map(episodeLabel).join(", "), title: `${episodes.length} neue Folgen von ${item.title}` };
  }

  const [season] = [...release.seasons].sort((a, b) => a.seasonNumber - b.seasonNumber);
  if (season) return { body: startBody(item), title: `Staffel ${season.seasonNumber} von ${item.title} startet heute` };

  return { body: startBody(item), title: `${item.title} erscheint heute` };
}

/**
 * One notification per item and release day at `time` ("HH:mm"): new episodes, season starts and
 * the start of films or seasonless items. Finished and dropped items stay quiet, past moments are skipped.
 */
export function buildWatchlistRequests(items: WatchItem[], time: string, now = new Date()) {
  const normalizedTime = normalizeTime(time, DEFAULT_WATCH_TIME);

  return items
    .filter((item) => item.status !== "COMPLETED" && item.status !== "DROPPED")
    .flatMap((item) =>
      collectReleaseDays(item).flatMap((release) => {
        const date = combineDateTime(release.day, normalizedTime);
        return date && date > now ? [{ date, item, release }] : [];
      })
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_WATCH_NOTIFICATIONS)
    .map(({ date, item, release }) => {
      const { episodeId, ...texts } = releaseTexts(item, release);

      return buildDateRequest({
        ...texts,
        ...(episodeId ? { categoryIdentifier: WATCH_EPISODE_CATEGORY } : {}),
        data: { itemId: item.id, module: "watchlist", ...(episodeId ? { episodeId } : {}) },
        date,
        identifier: `watch-${item.id}-${release.day}`,
        kind: "watchlist"
      });
    });
}
