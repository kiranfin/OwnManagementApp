import { apiRequest } from "./client";
import { MediaType, WatchEpisode, WatchItem, WatchSeason, WatchStatus } from "../types";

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
};

export type UpdateWatchItemInput = Partial<CreateWatchItemInput>;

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

export const watchlistApi = {
  createEpisode: (token: string, seasonId: string, input: CreateWatchEpisodeInput) =>
    apiRequest<WatchEpisode>(`/watchlist/seasons/${seasonId}/episodes`, { body: input, method: "POST", token }),
  createSeason: (token: string, itemId: string, input: CreateWatchSeasonInput) =>
    apiRequest<WatchSeason>(`/watchlist/${itemId}/seasons`, { body: input, method: "POST", token }),
  create: (token: string, input: CreateWatchItemInput) =>
    apiRequest<WatchItem>("/watchlist", { body: input, method: "POST", token }),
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
  update: (token: string, id: string, input: UpdateWatchItemInput) =>
    apiRequest<WatchItem>(`/watchlist/${id}`, { body: input, method: "PATCH", token })
};
