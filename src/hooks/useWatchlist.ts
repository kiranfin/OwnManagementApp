import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import {
  CreateWatchEpisodeInput,
  CreateWatchSeasonInput,
  WatchlistImportFile,
  watchlistApi
} from "../api/watchlist.api";
import { toCreateInput, toItemInput, WatchItemForm } from "../components/watchlist/watchForm";
import { useAuthStore } from "../store/auth.store";
import { MediaType, WatchEpisode, WatchItem, WatchSeason } from "../types";
import { replaceById } from "../utils/listCache";

type GenreInput = { mediaType: MediaType; name: string };

type WatchlistHandlers = {
  onCreated: () => void;
  onImported: () => void;
  onRemoved: () => void;
  onUpdated: (item: WatchItem) => void;
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

function failure(title: string) {
  return (error: unknown) => Alert.alert(title, errorMessage(error));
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

/** Every change of the Watchlist. The handlers let the screen close sheets and reset forms after a save. */
export function useWatchlistActions(handlers: WatchlistHandlers) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["watchlist"] });

  const create = useMutation({
    mutationFn: async (form: WatchItemForm) => {
      const created = await watchlistApi.create(token, toCreateInput(form));
      return form.coverUpload ? watchlistApi.uploadCover(token, created.id, form.coverUpload) : created;
    },
    onError: failure("Eintrag konnte nicht erstellt werden"),
    onSuccess: () => {
      handlers.onCreated();
      invalidate();
    }
  });

  const importFile = useMutation({
    mutationFn: ({ file, mediaType }: { file: WatchlistImportFile; mediaType: MediaType }) => watchlistApi.importFile(token, file, mediaType),
    onError: failure("Import fehlgeschlagen"),
    onSuccess: (result) => {
      handlers.onImported();
      invalidate();
      Alert.alert(
        "Import fertig",
        `${result.created} von ${result.total} Einträgen neu importiert${result.skipped ? `, ${result.skipped} waren schon vorhanden` : ""}${result.updated ? `, bei ${result.updated} wurden Genres oder Cover ergänzt` : ""}.`
      );
    }
  });

  const addGenre = useMutation({
    mutationFn: (input: GenreInput) => watchlistApi.createGenre(token, input),
    onError: failure("Genre konnte nicht angelegt werden"),
    onSuccess: invalidate
  });

  const removeGenre = useMutation({
    mutationFn: (input: GenreInput) => watchlistApi.removeGenre(token, input),
    onError: failure("Genre konnte nicht gelöscht werden"),
    onSuccess: invalidate
  });

  const update = useMutation({
    mutationFn: async ({ form, item }: { form: WatchItemForm; item: WatchItem }) => {
      const updated = await watchlistApi.update(token, item.id, toItemInput(form));
      return form.coverUpload ? watchlistApi.uploadCover(token, item.id, form.coverUpload) : updated;
    },
    onError: failure("Eintrag konnte nicht gespeichert werden"),
    onSuccess: (item) => {
      handlers.onUpdated(item);
      invalidate();
    }
  });

  const remove = useMutation({
    mutationFn: (item: WatchItem) => watchlistApi.remove(token, item.id),
    onError: failure("Eintrag konnte nicht gelöscht werden"),
    onSuccess: () => {
      handlers.onRemoved();
      invalidate();
    }
  });

  const addSeason = useMutation({
    mutationFn: ({ input, itemId }: { input: CreateWatchSeasonInput; itemId: string }) => watchlistApi.createSeason(token, itemId, input),
    onError: failure("Staffel konnte nicht erstellt werden"),
    onSuccess: invalidate
  });

  const removeSeason = useMutation({
    mutationFn: (season: WatchSeason) => watchlistApi.removeSeason(token, season.id),
    onError: failure("Staffel konnte nicht gelöscht werden"),
    onSuccess: invalidate
  });

  const addEpisode = useMutation({
    mutationFn: ({ input, seasonId }: { input: CreateWatchEpisodeInput; seasonId: string }) => watchlistApi.createEpisode(token, seasonId, input),
    onError: failure("Folge konnte nicht erstellt werden"),
    onSuccess: invalidate
  });

  const setWatched = useMutation({
    mutationFn: ({ episode, watched }: { episode: WatchEpisode; watched: boolean }) => watchlistApi.updateEpisode(token, episode.id, { watched }),
    onError: failure("Folge konnte nicht aktualisiert werden"),
    onSuccess: invalidate
  });

  const removeEpisode = useMutation({
    mutationFn: (episode: WatchEpisode) => watchlistApi.removeEpisode(token, episode.id),
    onError: failure("Folge konnte nicht gelöscht werden"),
    onSuccess: invalidate
  });

  // The answer holds the whole entry with its new episodes, so it replaces the cached one without a reload.
  const putItem = (item: WatchItem) =>
    queryClient.setQueryData<WatchItem[]>(["watchlist", userId], (current) => current && replaceById(current, item.id, item));

  const link = useMutation({
    mutationFn: ({ externalId, item }: { externalId: string; item: WatchItem }) => watchlistApi.link(token, item.id, externalId),
    onError: failure("Eintrag konnte nicht verknüpft werden"),
    onSuccess: putItem
  });

  const syncNow = useMutation({
    mutationFn: (item: WatchItem) => watchlistApi.sync(token, item.id),
    onError: failure("Folgen konnten nicht aktualisiert werden"),
    onSuccess: putItem
  });

  const setAutoSync = useMutation({
    mutationFn: ({ autoSync, item }: { autoSync: boolean; item: WatchItem }) => watchlistApi.update(token, item.id, { autoSync }),
    onError: failure("Einstellung konnte nicht gespeichert werden"),
    onSuccess: putItem
  });

  return { addEpisode, addGenre, addSeason, create, importFile, link, remove, removeEpisode, removeGenre, removeSeason, setAutoSync, setWatched, syncNow, update };
}
