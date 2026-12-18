import { Platform } from "react-native";
import { apiRequest } from "./client";
import { toApiDate } from "../utils/watchlist";
import { MediaType, WatchEpisode, WatchGenre, WatchItem, WatchSeason, WatchStatus } from "../types";

/** Creating with a link and linking later make the backend read the whole source and all its episodes. */
export const WATCHLIST_SYNC_TIMEOUT_MS = 25_000;

export type CreateWatchItemInput = {
  title: string;
  mediaType: MediaType;
  status?: WatchStatus;
  platform?: string;
  releaseDate?: string;
  progress?: number;
  totalEpisodes?: number;
  rating?: number;
  notes?: string;
  genres?: string[];
  /** null removes the cover. */
  coverUrl?: string | null;
  /** Id of the database entry (`TVMAZE:123`, `ANILIST:456`, `IMDB:tt123`) the entry is linked to, which turns on the sync. */
  externalId?: string;
};

export type UpdateWatchItemInput = Partial<CreateWatchItemInput> & {
  /** false stops the automatic update of episodes, the manual ones stay. */
  autoSync?: boolean;
};

export type CreateWatchSeasonInput = {
  seasonNumber: number;
  title?: string;
  releaseDate?: string;
};

export type UpdateWatchSeasonInput = Partial<CreateWatchSeasonInput>;

export type CreateWatchEpisodeInput = {
  episodeNumber: number;
  title?: string;
  releaseDate?: string;
  watched?: boolean;
};

export type UpdateWatchEpisodeInput = Partial<CreateWatchEpisodeInput>;

export type WatchlistImportFile = {
  /** Set on web, where the picker hands over a real File object. */
  file?: Blob;
  mimeType?: string;
  name: string;
  uri: string;
};

export type WatchCoverUpload = {
  mimeType?: string;
  name: string;
  uri: string;
};

export type WatchlistImportResult = {
  created: number;
  skipped: number;
  total: number;
  /** Existing entries that received genres from the file. */
  updated: number;
};

/** A movie, series or anime found in a public database (IMDb, TVMaze, AniList) to fill in a new entry. */
export type WatchLookupResult = {
  coverUrl: string | null;
  genres: string[];
  id: string;
  mediaType: MediaType;
  /** Genres and release date still have to be loaded with `lookupDetails` once this result is picked. */
  needsDetails: boolean;
  originalTitle: string | null;
  platform: string | null;
  /** YYYY-MM-DD, only when the exact day is known. */
  releaseDate: string | null;
  source: "ANILIST" | "IMDB" | "TVMAZE";
  title: string;
  totalEpisodes: number | null;
  year: number | null;
};

export type WatchLookupDetails = {
  genres: string[];
  releaseDate: string | null;
};

/** The fields of a search result the backend uses to fill an entry. Empty ones are left out. */
function linkBody(result: WatchLookupResult) {
  return {
    coverUrl: result.coverUrl ?? undefined,
    externalId: result.id,
    genres: result.genres.length ? result.genres : undefined,
    mediaType: result.mediaType,
    platform: result.platform ?? undefined,
    releaseDate: result.releaseDate ? toApiDate(result.releaseDate) : undefined,
    totalEpisodes: result.totalEpisodes ?? undefined
  };
}

export const watchlistApi = {
  lookup: (token: string, query: string) =>
    apiRequest<WatchLookupResult[]>(`/watchlist/lookup?q=${encodeURIComponent(query)}`, { timeoutMs: 15_000, token }),
  lookupDetails: (token: string, id: string) =>
    apiRequest<WatchLookupDetails>(`/watchlist/lookup/details?id=${encodeURIComponent(id)}`, { token }),
  uploadCover: async (token: string, itemId: string, file: WatchCoverUpload) => {
    const formData = new FormData();

    if (Platform.OS === "web") {
      formData.append("file", await (await fetch(file.uri)).blob(), file.name);
    } else {
      formData.append("file", { name: file.name, type: file.mimeType ?? "image/jpeg", uri: file.uri } as unknown as Blob);
    }

    return apiRequest<WatchItem>(`/watchlist/${itemId}/cover`, { formData, method: "POST", timeoutMs: 60_000, token });
  },
  createGenre: (token: string, input: { mediaType: MediaType; name: string }) =>
    apiRequest<WatchGenre>("/watchlist/genres", { body: input, method: "POST", token }),
  listGenres: (token: string) => apiRequest<WatchGenre[]>("/watchlist/genres", { token }),
  removeGenre: (token: string, input: { mediaType: MediaType; name: string }) =>
    apiRequest<{ success: true }>(
      `/watchlist/genres?mediaType=${input.mediaType}&name=${encodeURIComponent(input.name)}`,
      { method: "DELETE", token }
    ),
  importFile: (token: string, file: WatchlistImportFile, mediaType: MediaType) => {
    const formData = new FormData();
    formData.append("mediaType", mediaType);

    if (file.file) {
      formData.append("file", file.file, file.name);
    } else {
      // React Native reads the file from the uri when the request is sent.
      formData.append("file", { name: file.name, type: file.mimeType ?? "application/octet-stream", uri: file.uri } as unknown as Blob);
    }

    return apiRequest<WatchlistImportResult>("/watchlist/import", { formData, method: "POST", timeoutMs: 120_000, token });
  },
  createEpisode: (token: string, seasonId: string, input: CreateWatchEpisodeInput) =>
    apiRequest<WatchEpisode>(`/watchlist/seasons/${seasonId}/episodes`, { body: input, method: "POST", token }),
  createSeason: (token: string, itemId: string, input: CreateWatchSeasonInput) =>
    apiRequest<WatchSeason>(`/watchlist/${itemId}/seasons`, { body: input, method: "POST", token }),
  create: (token: string, input: CreateWatchItemInput) =>
    apiRequest<WatchItem>("/watchlist", { body: input, method: "POST", timeoutMs: input.externalId ? WATCHLIST_SYNC_TIMEOUT_MS : undefined, token }),
  removeEpisode: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/watchlist/episodes/${id}`, { method: "DELETE", token }),
  list: (token: string) => apiRequest<WatchItem[]>("/watchlist", { token }),
  remove: (token: string, id: string) => apiRequest<{ success: true }>(`/watchlist/${id}`, { method: "DELETE", token }),
  removeSeason: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/watchlist/seasons/${id}`, { method: "DELETE", token }),
  updateEpisode: (token: string, id: string, input: UpdateWatchEpisodeInput) =>
    apiRequest<WatchEpisode>(`/watchlist/episodes/${id}`, { body: input, method: "PATCH", token }),
  updateSeason: (token: string, id: string, input: UpdateWatchSeasonInput) =>
    apiRequest<WatchSeason>(`/watchlist/seasons/${id}`, { body: input, method: "PATCH", token }),
  /** Links an entry to a search result and syncs it once. Type, cover, platform, genres, date and episode count overwrite the entry's, like a new entry from the result. */
  link: (token: string, id: string, result: WatchLookupResult) =>
    apiRequest<WatchItem>(`/watchlist/${id}/link`, { body: linkBody(result), method: "POST", timeoutMs: WATCHLIST_SYNC_TIMEOUT_MS, token }),
  /** Updates seasons and episodes from the source now (the backend allows it once a minute per entry). */
  sync: (token: string, id: string) => apiRequest<WatchItem>(`/watchlist/${id}/sync`, { method: "POST", token }),
  update: (token: string, id: string, input: UpdateWatchItemInput) =>
    apiRequest<WatchItem>(`/watchlist/${id}`, { body: input, method: "PATCH", token })
};
