import { MediaType, WatchItem } from "../types";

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

export function releaseCountdown(value: string | null) {
  const days = daysUntilRelease(value);
  if (days === null) return "";
  if (days <= 0) return "Heute";
  if (days === 1) return "Morgen";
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
