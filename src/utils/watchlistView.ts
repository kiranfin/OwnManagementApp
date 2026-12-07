import { MediaType, WatchGenre, WatchItem } from "../types";
import { isUpcoming, sortItems } from "./watchlist";

export type MediaFilter = "ALL" | MediaType;

const MEDIA_TYPES: MediaType[] = ["ANIME", "MOVIE", "SERIES"];

type ViewFilters = { genre: string | null; media: MediaFilter; query: string };

/** Everything the Watchlist screen shows, derived from the entries and the active filters. */
export type WatchlistView = {
  /** Number of entries per media chip, ignoring the filters. */
  counts: Record<MediaFilter, number>;
  continueItems: WatchItem[];
  /** Genres of the selected type with the number of entries, most used first. Created but unused genres count 0. */
  genreOptions: [string, number][];
  /** Entries per genre and type, key `TYPE:Genre`. */
  genreUsage: Map<string, number>;
  genresByType: Record<MediaType, string[]>;
  sections: { items: WatchItem[]; mediaType: MediaType }[];
  /** The genre filter, or null when it does not exist for the selected type (it must not keep filtering). */
  selectedGenre: string | null;
  upcomingItems: WatchItem[];
  visibleItems: WatchItem[];
};

export function buildWatchlistView(allItems: WatchItem[], customGenres: WatchGenre[], filters: ViewFilters): WatchlistView {
  const matchesMedia = (mediaType: MediaType) => filters.media === "ALL" || mediaType === filters.media;

  const counts = new Map<string, number>();
  for (const genre of customGenres) {
    if (matchesMedia(genre.mediaType) && !counts.has(genre.name)) counts.set(genre.name, 0);
  }
  for (const item of allItems) {
    if (!matchesMedia(item.mediaType)) continue;
    for (const genre of item.genres ?? []) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }
  const genreOptions = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const selectedGenre = filters.genre && genreOptions.some(([genre]) => genre === filters.genre) ? filters.genre : null;

  const sets: Record<MediaType, Set<string>> = { ANIME: new Set(), MOVIE: new Set(), SERIES: new Set() };
  const genreUsage = new Map<string, number>();
  for (const genre of customGenres) sets[genre.mediaType].add(genre.name);
  for (const item of allItems) {
    for (const genre of item.genres ?? []) {
      sets[item.mediaType].add(genre);
      const key = `${item.mediaType}:${genre}`;
      genreUsage.set(key, (genreUsage.get(key) ?? 0) + 1);
    }
  }
  const sorted = (set: Set<string>) => [...set].sort((a, b) => a.localeCompare(b));

  const search = filters.query.trim().toLowerCase();
  const visibleItems = sortItems(
    allItems.filter(
      (item) =>
        matchesMedia(item.mediaType) &&
        (!selectedGenre || (item.genres ?? []).includes(selectedGenre)) &&
        (!search || item.title.toLowerCase().includes(search))
    )
  );

  return {
    continueItems: visibleItems.filter((item) => item.status === "WATCHING"),
    counts: {
      ALL: allItems.length,
      ANIME: allItems.filter((item) => item.mediaType === "ANIME").length,
      MOVIE: allItems.filter((item) => item.mediaType === "MOVIE").length,
      SERIES: allItems.filter((item) => item.mediaType === "SERIES").length
    },
    genreOptions,
    genresByType: { ANIME: sorted(sets.ANIME), MOVIE: sorted(sets.MOVIE), SERIES: sorted(sets.SERIES) },
    genreUsage,
    sections: MEDIA_TYPES.map((mediaType) => ({ items: visibleItems.filter((item) => item.mediaType === mediaType), mediaType })),
    selectedGenre,
    upcomingItems: visibleItems.filter(isUpcoming),
    visibleItems
  };
}
