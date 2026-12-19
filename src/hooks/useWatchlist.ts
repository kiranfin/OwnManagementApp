import { haptic } from "../utils/haptics";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import {
  CreateWatchEpisodeInput,
  CreateWatchSeasonInput,
  WatchlistImportFile,
  WatchLookupResult,
  watchlistApi
} from "../api/watchlist.api";
import { toCreateInput, toItemInput, WatchItemForm } from "../components/watchlist/watchForm";
import { useAuthStore } from "../store/auth.store";
import { MediaType, WatchEpisode, WatchGenre, WatchItem, WatchSeason, WatchStatus } from "../types";
import { userErrorMessage } from "../utils/errors";
import { removeById, replaceById } from "../utils/listCache";
import { deleteWithUndo } from "../utils/deleteWithUndo";
import { optimisticChange } from "../utils/optimistic";
import { addEpisodeTo, addSeasonTo, dropEpisode, dropSeason, putEpisode, setEpisodeWatched } from "../utils/watchCache";
import { usePendingIds } from "./usePendingIds";

type GenreInput = { mediaType: MediaType; name: string };

type WatchlistHandlers = {
  onCreated: () => void;
  onImported: () => void;
  onRemoved: () => void;
  onUpdated: (item: WatchItem) => void;
};

const WATCHED_KEY = ["watchlist", "watched"] as const;

const episodeOf = ({ episode }: { episode: WatchEpisode }) => episode.id;

function failure(title: string) {
  return (error: unknown) => showAlert(title, userErrorMessage(error));
}

/** The entries and the genres the user created. */
export function useWatchlistData() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const enabled = Boolean(token && userId);

  const items = useQuery({ enabled, queryFn: () => watchlistApi.list(token), queryKey: ["watchlist", userId] });
  const genres = useQuery({ enabled, queryFn: () => watchlistApi.listGenres(token), queryKey: ["watchlist", "genres", userId] });

  return { genres, items };
}

/**
 * Every change of the Watchlist. The handlers let the screen close sheets and reset forms after a save. Changes of
 * episodes, seasons, status and genres show in the cached list at once and are taken back with an alert when the
 * request fails; the answer of the backend is written into the cache, the list is never reloaded.
 */
export function useWatchlistActions(handlers: WatchlistHandlers) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const itemsKey = ["watchlist", userId] as const;
  const genresKey = ["watchlist", "genres", userId] as const;
  const itemsFilter = { exact: true, queryKey: itemsKey };
  const genresFilter = { exact: true, queryKey: genresKey };

  /** The change of one of the lists in the cache, with the answer of the backend written in afterwards. */
  const change = (apply: (items: WatchItem[]) => WatchItem[]) => queryClient.setQueryData<WatchItem[]>(itemsKey, (current) => current && apply(current));
  const optimistic = <TAnswer>(apply: (items: WatchItem[]) => WatchItem[], request: () => Promise<TAnswer>, title: string) =>
    optimisticChange<WatchItem[], TAnswer>(queryClient, itemsFilter, apply, request, title);

  // The answer holds the whole entry with its new episodes, so it replaces the cached one without a reload.
  const putItem = (item: WatchItem) => change((current) => replaceById(current, item.id, item));

  const create = useMutation({
    mutationFn: async (form: WatchItemForm) => {
      const created = await watchlistApi.create(token, toCreateInput(form));
      return form.coverUpload ? watchlistApi.uploadCover(token, created.id, form.coverUpload) : created;
    },
    onError: failure("Eintrag konnte nicht erstellt werden"),
    onSuccess: (item) => {
      putItem(item);
      handlers.onCreated();
    }
  });

  const importFile = useMutation({
    mutationFn: ({ file, mediaType }: { file: WatchlistImportFile; mediaType: MediaType }) => watchlistApi.importFile(token, file, mediaType),
    onError: failure("Import fehlgeschlagen"),
    onSuccess: (result) => {
      handlers.onImported();
      // The import creates many entries and fills genres of existing ones, only a reload shows that.
      void queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      showAlert(
        "Import fertig",
        `${result.created} von ${result.total} Einträgen neu importiert${result.skipped ? `, ${result.skipped} waren schon vorhanden` : ""}${result.updated ? `, bei ${result.updated} wurden Genres oder Cover ergänzt` : ""}.`,
        undefined,
        { tone: "success" }
      );
    }
  });

  const addGenre = useMutation({
    mutationFn: (input: GenreInput) => watchlistApi.createGenre(token, input),
    onError: failure("Genre konnte nicht angelegt werden"),
    onSuccess: (genre) => queryClient.setQueryData<WatchGenre[]>(genresKey, (current) => current && replaceById(current, genre.id, genre))
  });

  const removeGenre = useMutation({
    mutationFn: async (input: GenreInput) => {
      const matches = (genre: WatchGenre) => genre.mediaType === input.mediaType && genre.name.toLowerCase() === input.name.toLowerCase();
      const answer = await optimisticChange<WatchGenre[], { success: true }>(
        queryClient,
        genresFilter,
        (genres) => genres.filter((genre) => !matches(genre)),
        () => watchlistApi.removeGenre(token, input),
        "Genre konnte nicht gelöscht werden"
      );
      // The backend also takes the genre off every entry of that type.
      if (answer) {
        change((items) =>
          items.map((item) =>
            item.mediaType === input.mediaType && item.genres.some((genre) => genre.toLowerCase() === input.name.toLowerCase())
              ? { ...item, genres: item.genres.filter((genre) => genre.toLowerCase() !== input.name.toLowerCase()) }
              : item
          )
        );
      }
    }
  });

  const update = useMutation({
    mutationFn: async ({ form, item }: { form: WatchItemForm; item: WatchItem }) => {
      const updated = await watchlistApi.update(token, item.id, toItemInput(form));
      return form.coverUpload ? watchlistApi.uploadCover(token, item.id, form.coverUpload) : updated;
    },
    onError: failure("Eintrag konnte nicht gespeichert werden"),
    onSuccess: (item) => {
      putItem(item);
      handlers.onUpdated(item);
    }
  });

  // Only the status goes over the wire, not the whole form of the entry.
  const setStatus = useMutation({
    mutationFn: async ({ item, status }: { item: WatchItem; status: WatchStatus }) => {
      const saved = await optimistic(
        (items) => items.map((entry) => (entry.id === item.id ? { ...entry, status } : entry)),
        () => watchlistApi.update(token, item.id, { status }),
        "Status konnte nicht gespeichert werden"
      );
      if (saved) putItem(saved);
    }
  });

  // Deleting hides the entry at once and waits for the undo time before the request goes out.
  const remove = (item: WatchItem) => {
    handlers.onRemoved();
    return deleteWithUndo<WatchItem[]>({
      change: (items) => removeById(items, item.id),
      errorTitle: "Eintrag konnte nicht gelöscht werden",
      filters: itemsFilter,
      queryClient,
      request: () => watchlistApi.remove(token, item.id),
      text: `${item.title} gelöscht`
    });
  };

  const addSeason = useMutation({
    mutationFn: ({ input, itemId }: { input: CreateWatchSeasonInput; itemId: string }) => watchlistApi.createSeason(token, itemId, input),
    onError: failure("Staffel konnte nicht erstellt werden"),
    onSuccess: (season, { itemId }) => change((items) => addSeasonTo(items, itemId, season))
  });

  const removeSeason = useMutation({
    mutationFn: (season: WatchSeason) =>
      optimistic((items) => dropSeason(items, season.id), () => watchlistApi.removeSeason(token, season.id), "Staffel konnte nicht gelöscht werden")
  });

  const addEpisode = useMutation({
    mutationFn: ({ input, seasonId }: { input: CreateWatchEpisodeInput; seasonId: string }) => watchlistApi.createEpisode(token, seasonId, input),
    onError: failure("Folge konnte nicht erstellt werden"),
    onSuccess: (episode, { seasonId }) => change((items) => addEpisodeTo(items, seasonId, episode))
  });

  // Keyed per episode (`markingIds`), so a tap on one episode never dims the others.
  const setWatched = useMutation({
    mutationFn: async ({ episode, watched }: { episode: WatchEpisode; watched: boolean }) => {
      if (watched) haptic.light();
      const saved = await optimistic(
        (items) => setEpisodeWatched(items, episode.id, watched),
        () => watchlistApi.updateEpisode(token, episode.id, { watched }),
        "Folge konnte nicht aktualisiert werden"
      );
      if (saved) change((items) => putEpisode(items, saved));
    },
    mutationKey: WATCHED_KEY
  });

  const removeEpisode = useMutation({
    mutationFn: (episode: WatchEpisode) =>
      optimistic((items) => dropEpisode(items, episode.id), () => watchlistApi.removeEpisode(token, episode.id), "Folge konnte nicht gelöscht werden")
  });

  const link = useMutation({
    mutationFn: ({ item, result }: { item: WatchItem; result: WatchLookupResult }) => watchlistApi.link(token, item.id, result),
    onError: failure("Eintrag konnte nicht verknüpft werden"),
    onSuccess: putItem
  });

  const syncNow = useMutation({
    mutationFn: (item: WatchItem) => watchlistApi.sync(token, item.id),
    onError: failure("Folgen konnten nicht aktualisiert werden"),
    onSuccess: putItem
  });

  const setAutoSync = useMutation({
    mutationFn: async ({ autoSync, item }: { autoSync: boolean; item: WatchItem }) => {
      const saved = await optimistic(
        (items) => items.map((entry) => (entry.id === item.id ? { ...entry, autoSync } : entry)),
        () => watchlistApi.update(token, item.id, { autoSync }),
        "Einstellung konnte nicht gespeichert werden"
      );
      if (saved) putItem(saved);
    }
  });

  const markingIds = usePendingIds(WATCHED_KEY, episodeOf);

  return { addEpisode, addGenre, addSeason, create, importFile, link, markingIds, remove, removeEpisode, removeGenre, removeSeason, setAutoSync, setStatus, setWatched, syncNow, update };
}
