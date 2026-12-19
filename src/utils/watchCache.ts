import { WatchEpisode, WatchItem, WatchSeason } from "../types";

/** Runs `change` on the seasons of every item. Items whose seasons come back identical keep their identity. */
function mapSeasons(items: WatchItem[], change: (seasons: WatchSeason[], item: WatchItem) => WatchSeason[]) {
  return items.map((item) => {
    const seasons = change(item.seasons, item);
    return seasons === item.seasons ? item : { ...item, seasons };
  });
}

/** Runs `change` on the episodes of every season, leaving untouched seasons and items as they are. */
function mapEpisodes(items: WatchItem[], change: (episodes: WatchEpisode[], season: WatchSeason) => WatchEpisode[]) {
  return mapSeasons(items, (seasons) => {
    const changed = seasons.map((season) => {
      const episodes = change(season.episodes, season);
      return episodes === season.episodes ? season : { ...season, episodes };
    });
    return changed.some((season, index) => season !== seasons[index]) ? changed : seasons;
  });
}

/** Changes the fields of one episode wherever it sits (watched, title). */
export function patchEpisode(items: WatchItem[], episodeId: string, patch: Partial<WatchEpisode>) {
  return mapEpisodes(items, (episodes) =>
    episodes.some((episode) => episode.id === episodeId) ? episodes.map((episode) => (episode.id === episodeId ? { ...episode, ...patch } : episode)) : episodes
  );
}

/** Marks an episode as watched or not, with the time like the backend sets it. */
export function setEpisodeWatched(items: WatchItem[], episodeId: string, watched: boolean, now = new Date()) {
  return patchEpisode(items, episodeId, { watched, watchedAt: watched ? now.toISOString() : null });
}

/** Puts the episode the backend answered in place of the cached one. */
export function putEpisode(items: WatchItem[], episode: WatchEpisode) {
  return patchEpisode(items, episode.id, episode);
}

/** The items without one episode. */
export function dropEpisode(items: WatchItem[], episodeId: string) {
  return mapEpisodes(items, (episodes) => (episodes.some((episode) => episode.id === episodeId) ? episodes.filter((episode) => episode.id !== episodeId) : episodes));
}

/** The items without one season (and its episodes). */
export function dropSeason(items: WatchItem[], seasonId: string) {
  return mapSeasons(items, (seasons) => (seasons.some((season) => season.id === seasonId) ? seasons.filter((season) => season.id !== seasonId) : seasons));
}

/** Adds the season the backend answered to its item, in season order. */
export function addSeasonTo(items: WatchItem[], itemId: string, season: WatchSeason) {
  return mapSeasons(items, (seasons, item) =>
    item.id === itemId ? [...seasons.filter((entry) => entry.id !== season.id), season].sort((a, b) => a.seasonNumber - b.seasonNumber) : seasons
  );
}

/** Adds the episode the backend answered to its season, in episode order. */
export function addEpisodeTo(items: WatchItem[], seasonId: string, episode: WatchEpisode) {
  return mapSeasons(items, (seasons) =>
    seasons.some((season) => season.id === seasonId)
      ? seasons.map((season) =>
          season.id === seasonId
            ? { ...season, episodes: [...season.episodes.filter((entry) => entry.id !== episode.id), episode].sort((a, b) => a.episodeNumber - b.episodeNumber) }
            : season
        )
      : seasons
  );
}
