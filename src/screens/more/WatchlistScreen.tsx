import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, LayoutGrid, List, Pencil, Plus, Save, Search, SlidersHorizontal, Star, Trash2, Tv, Upload, X } from "../../components/ui/icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Dispatch, memo, ReactNode, SetStateAction, useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";
import {
  CreateWatchEpisodeInput,
  CreateWatchItemInput,
  CreateWatchSeasonInput,
  WatchCoverUpload,
  WatchlistImportFile,
  WatchLookupResult,
  watchlistApi
} from "../../api/watchlist.api";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Screen } from "../../components/layout/Screen";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Fab } from "../../components/ui/Fab";
import { IconButton } from "../../components/ui/IconButton";
import { StatusPill } from "../../components/ui/StatusPill";
import { SectionTitle } from "../../components/ui/Typography";
import { BottomSheet, BottomSheetScrollView } from "../../components/ui/BottomSheet";
import { StateView } from "../../components/ui/StateView";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { isUploadedCover } from "../../utils/watchCover";
import { badgeTint, BadgeColors, getProgress, isUpcoming, mediaBadgeColors, mediaLabels, nextEpisode, progressInfo, releaseCountdown } from "../../utils/watchlist";
import { CoverImage, ItemCover, ItemTile } from "../../components/watchlist/WatchCover";
import { WatchLookupList } from "../../components/watchlist/WatchLookupList";
import { radius, spacing, typography } from "../../theme/tokens";
import { MediaType, WatchEpisode, WatchGenre, WatchItem, WatchSeason, WatchStatus } from "../../types";

type MediaSubFilter = "ALL" | MediaType;

type WatchItemForm = {
  /** Link or backend path of the current cover, empty when there is none. */
  coverUrl: string;
  /** Image chosen in this form, uploaded after the entry is saved. */
  coverUpload: WatchCoverUpload | null;
  genres: string[];
  mediaType: MediaType;
  notes: string;
  platform: string;
  rating: string;
  releaseDate: string;
  status: WatchStatus;
  title: string;
};

type SeasonForm = {
  releaseDate: string;
  seasonNumber: string;
  title: string;
};

type EpisodeForm = {
  episodeNumber: string;
  releaseDate: string;
  title: string;
};

type DetailTab = "GENERAL" | "SEASONS";

type ViewMode = "LIST" | "GRID";

/** How many library entries are shown at first and added each time the end of the list is reached. */
const PAGE_SIZE = 24;
const GRID_COLUMNS = 3;

type ListEntry =
  | { key: string; kind: "title"; title: string; upcomingToggle?: boolean }
  | { key: string; kind: "continue" }
  | { items: WatchItem[]; key: string; kind: "grid" }
  | { first: boolean; item: WatchItem; key: string; kind: "upcoming" | "item"; last: boolean };

const emptyItemForm: WatchItemForm = {
  coverUpload: null,
  coverUrl: "",
  genres: [],
  mediaType: "ANIME",
  notes: "",
  platform: "",
  rating: "",
  releaseDate: "",
  status: "PLANNED",
  title: ""
};

const emptySeasonForm: SeasonForm = {
  releaseDate: "",
  seasonNumber: "",
  title: ""
};

const emptyEpisodeForm: EpisodeForm = {
  episodeNumber: "",
  releaseDate: "",
  title: ""
};

const mediaOptions: { label: string; value: MediaType }[] = [
  { label: "Anime", value: "ANIME" },
  { label: "Film", value: "MOVIE" },
  { label: "Serie", value: "SERIES" }
];

const mediaSections: { label: string; value: MediaType }[] = [
  { label: "Anime", value: "ANIME" },
  { label: "Film", value: "MOVIE" },
  { label: "Serie", value: "SERIES" }
];

const mediaSubTabs: { label: string; value: MediaSubFilter }[] = [
  { label: "Alle", value: "ALL" },
  ...mediaSections
];

const statusOptions: { label: string; value: WatchStatus }[] = [
  { label: "Geplant", value: "PLANNED" },
  { label: "Aktiv", value: "WATCHING" },
  { label: "Fertig", value: "COMPLETED" },
  { label: "Pause", value: "PAUSED" },
  { label: "Abbruch", value: "DROPPED" }
];

const statusLabels: Record<WatchStatus, string> = {
  COMPLETED: "Fertig",
  DROPPED: "Abbruch",
  PAUSED: "Pause",
  PLANNED: "Geplant",
  WATCHING: "Aktiv"
};

const statusBadgeColors: Record<WatchStatus, BadgeColors> = {
  COMPLETED: { background: badgeTint("#15803D"), text: "#15803D" },
  DROPPED: { background: badgeTint("#B91C1C"), text: "#B91C1C" },
  PAUSED: { background: badgeTint("#EAB308"), text: "#EAB308" },
  PLANNED: { background: badgeTint("#BE185D"), text: "#BE185D" },
  WATCHING: { background: badgeTint("#2563EB"), text: "#2563EB" }
};

const ratingColors = ["#DC2626", "#EA580C", "#F97316", "#F59E0B", "#D97706", "#84CC16", "#65A30D", "#16A34A", "#15803D", "#047857"];

function ratingBadgeColors(rating: number | null): BadgeColors {
  if (!rating) return { background: badgeTint("#6E7485"), text: "#6E7485" };

  const color = ratingColors[Math.max(1, Math.min(10, rating)) - 1];
  return {
    background: badgeTint(color),
    text: color
  };
}

function formFromItem(item: WatchItem): WatchItemForm {
  return {
    coverUpload: null,
    coverUrl: item.coverUrl ?? "",
    genres: item.genres ?? [],
    mediaType: item.mediaType,
    notes: item.notes ?? "",
    platform: item.platform ?? "",
    rating: item.rating ? `${item.rating}` : "",
    releaseDate: toDateInput(item.releaseDate),
    status: item.status,
    title: item.title
  };
}

function toItemInput(form: WatchItemForm): CreateWatchItemInput {
  const cover = form.coverUrl.trim();

  return {
    // An uploaded image is sent separately. An unchanged uploaded cover is not sent at all, an empty field removes the cover.
    coverUrl: form.coverUpload || isUploadedCover(cover) ? undefined : cover || null,
    genres: form.genres,
    mediaType: form.mediaType,
    notes: form.notes.trim() || undefined,
    platform: form.platform.trim() || undefined,
    rating: toNumber(form.rating),
    releaseDate: toApiDate(form.releaseDate),
    status: form.status,
    title: form.title.trim()
  };
}

/** Fills the form with a movie, series or anime picked from the online search. */
function formFromLookup(form: WatchItemForm, result: WatchLookupResult): WatchItemForm {
  return {
    ...form,
    coverUpload: result.coverUrl ? null : form.coverUpload,
    coverUrl: result.coverUrl ?? (form.coverUpload ? "" : form.coverUrl),
    genres: result.genres,
    mediaType: result.mediaType,
    platform: result.platform ?? form.platform,
    releaseDate: toDateInput(result.releaseDate),
    title: result.title
  };
}

function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

function toApiDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("T")) return trimmed;

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toNumber(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formatDate(value: string | null) {
  if (!value) return "Ohne Release Date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);

  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function buildCalendarDays(month: Date) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      date,
      inMonth: date.getMonth() === month.getMonth(),
      iso: toIsoDate(date)
    };
  });
}

function sortItems(items: WatchItem[]) {
  return [...items].sort((a, b) => {
    if (a.releaseDate && b.releaseDate) return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
    if (a.releaseDate) return -1;
    if (b.releaseDate) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function WatchlistScreen({ navigation }: { navigation?: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [activeMediaFilter, setActiveMediaFilter] = useState<MediaSubFilter>("ALL");
  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("LIST");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [createForm, setCreateForm] = useState<WatchItemForm>(emptyItemForm);
  const [selectedItem, setSelectedItem] = useState<WatchItem | null>(null);
  const [editingItem, setEditingItem] = useState<WatchItem | null>(null);
  const [editForm, setEditForm] = useState<WatchItemForm>(emptyItemForm);
  const [seasonForms, setSeasonForms] = useState<Record<string, SeasonForm>>({});
  const [episodeForms, setEpisodeForms] = useState<Record<string, EpisodeForm>>({});

  const items = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => watchlistApi.list(token),
    queryKey: ["watchlist", userId]
  });

  const customGenres = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => watchlistApi.listGenres(token),
    queryKey: ["watchlist", "genres", userId]
  });

  useEffect(() => {
    if (!selectedItem || !items.data) return;
    setSelectedItem(items.data.find((item) => item.id === selectedItem.id) ?? null);
  }, [items.data, selectedItem?.id]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["watchlist"] });

  const createMutation = useMutation({
    mutationFn: async () => {
      const created = await watchlistApi.create(token, toItemInput(createForm));
      return createForm.coverUpload ? watchlistApi.uploadCover(token, created.id, createForm.coverUpload) : created;
    },
    onError: (error) => Alert.alert("Eintrag konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setCreateForm(emptyItemForm);
      setCreateOpen(false);
      invalidate();
    }
  });

  const importMutation = useMutation({
    mutationFn: ({ file, mediaType }: { file: WatchlistImportFile; mediaType: MediaType }) => watchlistApi.importFile(token, file, mediaType),
    onError: (error) => Alert.alert("Import fehlgeschlagen", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (result) => {
      setImportOpen(false);
      invalidate();
      Alert.alert(
        "Import fertig",
        `${result.created} von ${result.total} Einträgen neu importiert${result.skipped ? `, ${result.skipped} waren schon vorhanden` : ""}${result.updated ? `, bei ${result.updated} wurden Genres oder Cover ergänzt` : ""}.`
      );
    }
  });

  const addGenreMutation = useMutation({
    mutationFn: (input: { mediaType: MediaType; name: string }) => watchlistApi.createGenre(token, input),
    onError: (error) => Alert.alert("Genre konnte nicht angelegt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const removeGenreMutation = useMutation({
    mutationFn: (input: { mediaType: MediaType; name: string }) => watchlistApi.removeGenre(token, input),
    onError: (error) => Alert.alert("Genre konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const updateMutation = useMutation({
    mutationFn: async ({ form, item }: { form: WatchItemForm; item: WatchItem }) => {
      const updated = await watchlistApi.update(token, item.id, toItemInput(form));
      return form.coverUpload ? watchlistApi.uploadCover(token, item.id, form.coverUpload) : updated;
    },
    onError: (error) => Alert.alert("Eintrag konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (updatedItem) => {
      setEditingItem(null);
      setSelectedItem(updatedItem);
      invalidate();
    }
  });

  const removeMutation = useMutation({
    mutationFn: (item: WatchItem) => watchlistApi.remove(token, item.id),
    onError: (error) => Alert.alert("Eintrag konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setSelectedItem(null);
      invalidate();
    }
  });

  const createSeasonMutation = useMutation({
    mutationFn: ({ input, itemId }: { input: CreateWatchSeasonInput; itemId: string }) => watchlistApi.createSeason(token, itemId, input),
    onError: (error) => Alert.alert("Staffel konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (_season, variables) => {
      setSeasonForms((current) => ({ ...current, [variables.itemId]: emptySeasonForm }));
      invalidate();
    }
  });

  const removeSeasonMutation = useMutation({
    mutationFn: (season: WatchSeason) => watchlistApi.removeSeason(token, season.id),
    onError: (error) => Alert.alert("Staffel konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const createEpisodeMutation = useMutation({
    mutationFn: ({ input, seasonId }: { input: CreateWatchEpisodeInput; seasonId: string }) =>
      watchlistApi.createEpisode(token, seasonId, input),
    onError: (error) => Alert.alert("Episode konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (_episode, variables) => {
      setEpisodeForms((current) => ({ ...current, [variables.seasonId]: emptyEpisodeForm }));
      invalidate();
    }
  });

  const updateEpisodeMutation = useMutation({
    mutationFn: ({ episode, watched }: { episode: WatchEpisode; watched: boolean }) => watchlistApi.updateEpisode(token, episode.id, { watched }),
    onError: (error) => Alert.alert("Episode konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const removeEpisodeMutation = useMutation({
    mutationFn: (episode: WatchEpisode) => watchlistApi.removeEpisode(token, episode.id),
    onError: (error) => Alert.alert("Episode konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const allItems = useMemo(() => items.data ?? [], [items.data]);

  // Genres of the selected type with the number of entries, most used first. Genres the user created
  // themselves are listed as well when no entry uses them yet.
  const genreOptions = useMemo(() => {
    const counts = new Map<string, number>();
    const matchesFilter = (mediaType: MediaType) => activeMediaFilter === "ALL" || mediaType === activeMediaFilter;

    for (const genre of customGenres.data ?? []) {
      if (matchesFilter(genre.mediaType) && !counts.has(genre.name)) counts.set(genre.name, 0);
    }
    for (const item of allItems) {
      if (!matchesFilter(item.mediaType)) continue;
      for (const genre of item.genres ?? []) counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [activeMediaFilter, allItems, customGenres.data]);

  // A genre that does not exist for the newly selected type must not keep filtering.
  const selectedGenre = activeGenre && genreOptions.some(([genre]) => genre === activeGenre) ? activeGenre : null;

  // All genres per type (created ones plus the ones on entries) and how many entries use each.
  const { genresByType, genreUsage } = useMemo(() => {
    const sets: Record<MediaType, Set<string>> = { ANIME: new Set(), MOVIE: new Set(), SERIES: new Set() };
    const usage = new Map<string, number>();

    for (const genre of customGenres.data ?? []) sets[genre.mediaType].add(genre.name);
    for (const item of allItems) {
      for (const genre of item.genres ?? []) {
        sets[item.mediaType].add(genre);
        usage.set(`${item.mediaType}:${genre}`, (usage.get(`${item.mediaType}:${genre}`) ?? 0) + 1);
      }
    }

    const sorted = (set: Set<string>) => [...set].sort((a, b) => a.localeCompare(b));
    return {
      genreUsage: usage,
      genresByType: { ANIME: sorted(sets.ANIME), MOVIE: sorted(sets.MOVIE), SERIES: sorted(sets.SERIES) } as Record<MediaType, string[]>
    };
  }, [allItems, customGenres.data]);

  const visibleItems = useMemo(() => {
    const search = query.trim().toLowerCase();
    return sortItems(
      allItems.filter(
        (item) =>
          (activeMediaFilter === "ALL" || item.mediaType === activeMediaFilter) &&
          (!selectedGenre || (item.genres ?? []).includes(selectedGenre)) &&
          (!search || item.title.toLowerCase().includes(search))
      )
    );
  }, [activeMediaFilter, allItems, query, selectedGenre]);

  const continueItems = useMemo(() => visibleItems.filter((item) => item.status === "WATCHING"), [visibleItems]);
  const upcomingItems = useMemo(() => visibleItems.filter(isUpcoming), [visibleItems]);

  const sectionedItems = useMemo(
    () =>
      mediaSections.map((section) => ({
        ...section,
        items: visibleItems.filter((item) => item.mediaType === section.value)
      })),
    [visibleItems]
  );

  const mediaTabCounts = useMemo(
    () => ({
      ALL: allItems.length,
      ANIME: allItems.filter((item) => item.mediaType === "ANIME").length,
      MOVIE: allItems.filter((item) => item.mediaType === "MOVIE").length,
      SERIES: allItems.filter((item) => item.mediaType === "SERIES").length
    }),
    [allItems]
  );

  const watchingCount = allItems.filter((item) => item.status === "WATCHING").length;

  // The list is flattened into one array so a FlatList only mounts the rows (and their cover images) that are on screen.
  const listEntries = useMemo(() => {
    const entries: ListEntry[] = [];

    if (continueItems.length) {
      entries.push({ key: "continue-title", kind: "title", title: `Weiter schauen · ${continueItems.length}` });
      entries.push({ key: "continue", kind: "continue" });
    }

    if (upcomingItems.length) {
      const shown = showAllUpcoming ? upcomingItems : upcomingItems.slice(0, 3);
      entries.push({ key: "upcoming-title", kind: "title", title: `Demnächst · ${upcomingItems.length}`, upcomingToggle: upcomingItems.length > 3 });
      shown.forEach((item, index) =>
        entries.push({ first: index === 0, item, key: `upcoming-${item.id}`, kind: "upcoming", last: index === shown.length - 1 })
      );
    }

    // Pagination: only the first `visibleCount` library entries (over all sections) are built, more are added at the end of the list.
    let remaining = visibleCount;

    for (const section of sectionedItems) {
      const shown = section.items.slice(0, remaining);
      if (!shown.length) continue;
      remaining -= shown.length;

      entries.push({ key: `title-${section.value}`, kind: "title", title: `${section.label} · ${section.items.length}` });

      if (viewMode === "GRID") {
        for (let start = 0; start < shown.length; start += GRID_COLUMNS) {
          const items = shown.slice(start, start + GRID_COLUMNS);
          entries.push({ items, key: `grid-${items[0].id}`, kind: "grid" });
        }
      } else {
        shown.forEach((item, index) =>
          entries.push({ first: index === 0, item, key: `item-${item.id}`, kind: "item", last: index === shown.length - 1 })
        );
      }
    }

    return entries;
  }, [continueItems.length, sectionedItems, showAllUpcoming, upcomingItems, viewMode, visibleCount]);

  const hasMore = visibleItems.length > visibleCount;
  const remainingCount = visibleItems.length - visibleCount;

  const loadMore = useCallback(() => {
    if (hasMore) setVisibleCount((count) => count + PAGE_SIZE);
  }, [hasMore]);

  // A new filter, search or view starts again at the first page.
  useEffect(() => setVisibleCount(PAGE_SIZE), [activeMediaFilter, query, selectedGenre, viewMode]);

  const selectItem = useCallback((item: WatchItem) => setSelectedItem(item), []);

  const renderEntry = ({ index, item: entry }: { index: number; item: ListEntry }) => {
    if (entry.kind === "title") {
      return (
        <View style={[ui.sectionHeader, { paddingBottom: spacing.sm, paddingTop: index === 0 ? 0 : 20 }]}>
          <SectionTitle>{entry.title}</SectionTitle>
          {entry.upcomingToggle ? (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setShowAllUpcoming((value) => !value)} style={ui.sectionAction}>
              <Text style={[ui.sectionActionText, { color: colors.accentText }]}>{showAllUpcoming ? "Weniger" : `Alle ${upcomingItems.length}`}</Text>
              <ChevronRight color={colors.accentText} size={15} />
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (entry.kind === "continue") {
      return (
        <ScrollView contentContainerStyle={ui.continueRow} horizontal showsHorizontalScrollIndicator={false} style={ui.continueScroller}>
          {continueItems.map((item) => (
            <ContinueCard
              item={item}
              key={item.id}
              loading={updateEpisodeMutation.isPending}
              onMarkWatched={(episode) => updateEpisodeMutation.mutate({ episode, watched: true })}
              onPress={() => setSelectedItem(item)}
            />
          ))}
        </ScrollView>
      );
    }

    if (entry.kind === "grid") {
      return (
        <View style={ui.gridRow}>
          {Array.from({ length: GRID_COLUMNS }, (_, column) => {
            const item = entry.items[column];
            return item ? <GridTile item={item} key={item.id} onPress={selectItem} /> : <View key={`empty-${column}`} style={ui.gridCell} />;
          })}
        </View>
      );
    }

    return (
      <GroupSegment first={entry.first} last={entry.last}>
        {entry.kind === "upcoming" ? (
          <UpcomingRow first={entry.first} item={entry.item} onPress={selectItem} />
        ) : (
          <WatchListRow first={entry.first} item={entry.item} onPress={selectItem} />
        )}
      </GroupSegment>
    );
  };

  const addSeason = (item: WatchItem) => {
    const form = seasonForms[item.id] ?? emptySeasonForm;
    const seasonNumber = toNumber(form.seasonNumber);
    if (!seasonNumber) return;

    createSeasonMutation.mutate({
      input: {
        releaseDate: toApiDate(form.releaseDate),
        seasonNumber,
        title: form.title.trim() || undefined
      },
      itemId: item.id
    });
  };

  const addEpisode = (season: WatchSeason) => {
    const form = episodeForms[season.id] ?? emptyEpisodeForm;
    const episodeNumber = toNumber(form.episodeNumber);
    if (!episodeNumber) return;

    createEpisodeMutation.mutate({
      input: {
        episodeNumber,
        releaseDate: toApiDate(form.releaseDate),
        title: form.title.trim() || undefined
      },
      seasonId: season.id
    });
  };

  if (items.isLoading) return <StateView title="Watchlist wird geladen" type="loading" />;
  if (items.isError) return <StateView message={items.error.message} title="Watchlist konnte nicht geladen werden" type="error" />;

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScreenHeader
            actions={
              <>
                <IconButton
                  accessibilityLabel="Genre filtern"
                  active={Boolean(selectedGenre)}
                  icon={SlidersHorizontal}
                  onPress={() => setFilterOpen(true)}
                />
                <IconButton
                  accessibilityLabel={viewMode === "LIST" ? "Rasteransicht" : "Listenansicht"}
                  icon={viewMode === "LIST" ? LayoutGrid : List}
                  onPress={() => setViewMode((mode) => (mode === "LIST" ? "GRID" : "LIST"))}
                />
                <IconButton accessibilityLabel="Importieren" icon={Upload} onPress={() => setImportOpen(true)} />
                <IconButton
                  accessibilityLabel={searchOpen ? "Suche schließen" : "Suchen"}
                  active={searchOpen}
                  icon={searchOpen ? X : Search}
                  onPress={() => {
                    setSearchOpen((value) => !value);
                    setQuery("");
                  }}
                />
              </>
            }
            onBack={() => navigation?.goBack()}
            subtitle={
              selectedGenre
                ? `${visibleItems.length} von ${allItems.length} · ${selectedGenre}`
                : `${allItems.length} Einträge${watchingCount ? ` · ${watchingCount} am Schauen` : ""}`
            }
            title="Watchlist"
          />

          {searchOpen ? (
            <View style={[ui.search, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Search color={colors.muted} size={16} />
              <TextInput
                accessibilityLabel="Watchlist durchsuchen"
                autoFocus
                onChangeText={setQuery}
                placeholder="Titel suchen…"
                placeholderTextColor={colors.muted}
                returnKeyType="search"
                style={[ui.searchInput, { color: colors.text }]}
                value={query}
              />
            </View>
          ) : null}

          <ChipRow>
            {mediaSubTabs.map((tab) => (
              <Chip
                active={activeMediaFilter === tab.value}
                count={mediaTabCounts[tab.value]}
                dotColor={tab.value === "ALL" ? undefined : mediaBadgeColors[tab.value].text}
                key={tab.value}
                label={tab.label}
                onPress={() => setActiveMediaFilter(tab.value)}
              />
            ))}
          </ChipRow>

          <FlatList
            contentContainerStyle={ui.content}
            data={listEntries}
            extraData={[colors, updateEpisodeMutation.isPending, showAllUpcoming]}
            initialNumToRender={12}
            keyExtractor={(entry) => entry.key}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.accentSoft }]}>
                  <Tv color={colors.accentText} size={30} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>{query.trim() ? "Nichts gefunden" : "Keine Einträge"}</Text>
                <Text style={[styles.emptyText, { color: colors.muted }]}>
                  {query.trim() ? "Kein Titel passt zu deiner Suche." : "Tippe auf Eintrag und füge einen Titel hinzu."}
                </Text>
              </View>
            }
            ListFooterComponent={
              <View style={styles.bottomSpacer}>
                {hasMore ? (
                  <Pressable accessibilityRole="button" onPress={loadMore} style={({ pressed }) => [ui.loadMore, { backgroundColor: colors.accentSoft }, pressed && ui.pressed]}>
                    <Text style={[ui.loadMoreText, { color: colors.accentText }]}>{`Mehr anzeigen · ${remainingCount} weitere`}</Text>
                  </Pressable>
                ) : null}
              </View>
            }
            maxToRenderPerBatch={8}
            onEndReached={loadMore}
            onEndReachedThreshold={0.6}
            removeClippedSubviews
            renderItem={renderEntry}
            showsVerticalScrollIndicator={false}
            style={styles.list}
            windowSize={7}
          />

          <Fab label="Eintrag" onPress={() => setCreateOpen(true)} />
        </View>
      </Screen>

      <FilterSheet
        activeGenre={selectedGenre}
        genreOptions={genreOptions}
        mediaLabel={activeMediaFilter === "ALL" ? "Alle Typen" : mediaLabels[activeMediaFilter]}
        onClose={() => setFilterOpen(false)}
        onGenreChange={setActiveGenre}
        onManageGenres={() => {
          setFilterOpen(false);
          setGenresOpen(true);
        }}
        visible={filterOpen}
      />

      <GenreManageSheet
        genresByType={genresByType}
        initialType={activeMediaFilter === "ALL" ? "ANIME" : activeMediaFilter}
        loading={addGenreMutation.isPending || removeGenreMutation.isPending}
        onAdd={(name, mediaType) => addGenreMutation.mutate({ mediaType, name })}
        onClose={() => setGenresOpen(false)}
        onRemove={(name, mediaType) => removeGenreMutation.mutate({ mediaType, name })}
        usage={genreUsage}
        visible={genresOpen}
      />

      <ImportSheet
        loading={importMutation.isPending}
        onClose={() => setImportOpen(false)}
        onImport={(file, mediaType) => importMutation.mutate({ file, mediaType })}
        visible={importOpen}
      />

      <WatchItemFormSheet
        form={createForm}
        genreSuggestions={genresByType}
        loading={createMutation.isPending}
        lookup
        onChange={setCreateForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => createMutation.mutate()}
        submitLabel="Eintrag anlegen"
        title="Neuer Eintrag"
        visible={createOpen}
      />

      <WatchItemFormSheet
        form={editForm}
        genreSuggestions={genresByType}
        loading={updateMutation.isPending}
        onChange={setEditForm}
        onClose={() => setEditingItem(null)}
        onSubmit={() => {
          if (editingItem) updateMutation.mutate({ form: editForm, item: editingItem });
        }}
        submitLabel="Änderungen speichern"
        title="Eintrag bearbeiten"
        visible={Boolean(editingItem)}
      />

      <WatchDetailSheet
        episodeForms={episodeForms}
        item={selectedItem}
        loading={removeMutation.isPending || createSeasonMutation.isPending || createEpisodeMutation.isPending}
        onAddEpisode={addEpisode}
        onAddSeason={addSeason}
        onClose={() => setSelectedItem(null)}
        onDelete={(item) => removeMutation.mutate(item)}
        onDeleteEpisode={(episode) => removeEpisodeMutation.mutate(episode)}
        onDeleteSeason={(season) => removeSeasonMutation.mutate(season)}
        onEdit={(item) => {
          setEditForm(formFromItem(item));
          setEditingItem(item);
        }}
        onEpisodeFormChange={(seasonId, patch) =>
          setEpisodeForms((current) => ({ ...current, [seasonId]: { ...(current[seasonId] ?? emptyEpisodeForm), ...patch } }))
        }
        onSeasonFormChange={(itemId, patch) =>
          setSeasonForms((current) => ({ ...current, [itemId]: { ...(current[itemId] ?? emptySeasonForm), ...patch } }))
        }
        onToggleEpisode={(episode) => updateEpisodeMutation.mutate({ episode, watched: !episode.watched })}
        seasonForms={seasonForms}
      />
    </>
  );
}

function statusColor(status: WatchStatus, colors: AppColors) {
  if (status === "WATCHING") return colors.accentText;
  if (status === "COMPLETED") return colors.successText;
  if (status === "PAUSED") return colors.warningText;
  if (status === "DROPPED") return colors.dangerText;
  return colors.textSoft;
}

function ContinueCard({
  item,
  loading,
  onMarkWatched,
  onPress
}: {
  item: WatchItem;
  loading: boolean;
  onMarkWatched: (episode: WatchEpisode) => void;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const next = nextEpisode(item);
  const progress = progressInfo(item);
  const subtitle = next
    ? `Staffel ${next.season.seasonNumber} · Folge ${next.episode.episodeNumber} von ${next.seasonTotal}`
    : progress?.label ?? mediaLabels[item.mediaType];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.continueCard, { backgroundColor: colors.card, borderColor: colors.border }, pressed && ui.pressed]}
    >
      <View style={ui.continueHeader}>
        <ItemTile item={item} />
        <View style={ui.rowText}>
          <Text numberOfLines={1} style={[ui.cardTitle, { color: colors.text }]}>
            {item.title}
          </Text>
          <Text numberOfLines={1} style={[ui.rowMeta, { color: colors.muted }]}>
            {subtitle}
          </Text>
        </View>
      </View>
      {progress ? (
        <View style={[ui.progressTrack, { backgroundColor: colors.input }]}>
          <View style={[ui.progressFill, { backgroundColor: colors.primary, width: `${Math.round(Math.min(1, progress.ratio) * 100)}%` }]} />
        </View>
      ) : null}
      {next ? (
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={(event) => {
            event.stopPropagation();
            onMarkWatched(next.episode);
          }}
          style={({ pressed }) => [ui.watchedButton, { backgroundColor: colors.accentSoft }, (pressed || loading) && ui.pressed]}
        >
          <Check color={colors.accentText} size={15} strokeWidth={2.6} />
          <Text style={[ui.watchedButtonText, { color: colors.accentText }]}>{`Folge ${next.episode.episodeNumber} gesehen`}</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

/** Cover card of the grid view: poster, title and status below it, rating on top of the poster. */
const GridTile = memo(function GridTile({ item, onPress }: { item: WatchItem; onPress: (item: WatchItem) => void }) {
  const colors = useThemeColors();
  const rating = ratingBadgeColors(item.rating);

  return (
    <Pressable accessibilityRole="button" onPress={() => onPress(item)} style={({ pressed }) => [ui.gridCell, pressed && ui.pressed]}>
      <View>
        <ItemCover item={item} />
        {item.rating ? (
          <View style={ui.gridRating}>
            <Star color={rating.text} fill={rating.text} size={10} />
            <Text style={ui.gridRatingText}>{item.rating}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={[ui.gridTitle, { color: colors.text }]}>
        {item.title}
      </Text>
      <Text numberOfLines={1} style={[ui.gridMeta, { color: statusColor(item.status, colors) }]}>
        {statusLabels[item.status]}
      </Text>
    </Pressable>
  );
});

/** One row of a rounded card group. The card is drawn per row so the rows can be virtualized. */
function GroupSegment({ children, first, last }: { children: ReactNode; first: boolean; last: boolean }) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        ui.groupSegment,
        { backgroundColor: colors.card, borderColor: colors.border },
        first && ui.groupFirst,
        last && ui.groupLast
      ]}
    >
      {children}
    </View>
  );
}

const UpcomingRow = memo(function UpcomingRow({ first, item, onPress }: { first: boolean; item: WatchItem; onPress: (item: WatchItem) => void }) {
  const colors = useThemeColors();
  const date = item.releaseDate ? new Date(item.releaseDate) : null;
  const weekday = date ? date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").toUpperCase() : "";
  const day = date ? `${date.getDate()}` : "";
  const tileBackground = first ? colors.accentSoft : colors.input;
  const tileColor = first ? colors.accentText : colors.textSoft;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(item)}
      style={({ pressed }) => [ui.row, !first && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }, pressed && ui.pressed]}
    >
      <View style={[ui.dateTile, { backgroundColor: tileBackground }]}>
        <Text style={[ui.dateWeekday, { color: tileColor }]}>{weekday}</Text>
        <Text style={[ui.dateDay, { color: tileColor }]}>{day}</Text>
      </View>
      <View style={ui.rowText}>
        <Text numberOfLines={1} style={[ui.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <View style={ui.rowMetaLine}>
          <View style={[ui.dot, { backgroundColor: mediaBadgeColors[item.mediaType].text }]} />
          <Text numberOfLines={1} style={[ui.rowMeta, { color: colors.muted }]}>
            {`${mediaLabels[item.mediaType]} · ${statusLabels[item.status]}`}
          </Text>
        </View>
      </View>
      <StatusPill label={releaseCountdown(item.releaseDate)} tone={first ? "accent" : "neutral"} />
    </Pressable>
  );
});

const WatchListRow = memo(function WatchListRow({ first, item, onPress }: { first: boolean; item: WatchItem; onPress: (item: WatchItem) => void }) {
  const colors = useThemeColors();
  const progress = progressInfo(item);
  const upcoming = isUpcoming(item);
  const rating = ratingBadgeColors(item.rating);
  const detail = upcoming ? `ab ${formatDate(item.releaseDate)}` : progress ? progress.label : item.releaseDate ? formatDate(item.releaseDate) : item.platform;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(item)}
      style={({ pressed }) => [ui.row, !first && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }, pressed && ui.pressed]}
    >
      <ItemTile item={item} />
      <View style={ui.rowText}>
        <Text numberOfLines={1} style={[ui.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <Text numberOfLines={1} style={[ui.rowMeta, { color: colors.muted }]}>
          <Text style={[ui.rowStatus, { color: statusColor(item.status, colors) }]}>{statusLabels[item.status]}</Text>
          {detail ? ` · ${detail}` : ""}
        </Text>
      </View>
      {upcoming ? (
        <StatusPill label={releaseCountdown(item.releaseDate)} />
      ) : item.rating ? (
        <View style={[ui.ratingPill, { backgroundColor: rating.background }]}>
          <Star color={rating.text} fill={rating.text} size={11} />
          <Text style={[ui.ratingText, { color: rating.text }]}>{item.rating}</Text>
        </View>
      ) : (
        <StatusPill label="ohne Rating" />
      )}
    </Pressable>
  );
});

const ui = StyleSheet.create({
  cardTitle: {
    fontSize: 15,
    fontWeight: "600"
  },
  content: {
    paddingTop: 4
  },
  continueCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 10,
    padding: 14,
    width: 236
  },
  continueHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  continueRow: {
    gap: spacing.md,
    paddingRight: spacing.lg
  },
  continueScroller: {
    marginRight: -spacing.lg
  },
  dateDay: {
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 19
  },
  dateTile: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 44,
    justifyContent: "center",
    width: 40
  },
  dateWeekday: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4
  },
  dot: {
    borderRadius: 4,
    height: 7,
    width: 7
  },
  gridCell: {
    flex: 1,
    gap: 4
  },
  gridMeta: {
    fontSize: 11,
    fontWeight: "600"
  },
  gridRating: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.68)",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    position: "absolute",
    right: 6,
    top: 6
  },
  gridRatingText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700"
  },
  gridRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: 14
  },
  gridTitle: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 17,
    marginTop: 2
  },
  groupFirst: {
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderTopWidth: 1
  },
  groupLast: {
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
    borderBottomWidth: 1
  },
  groupSegment: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 14
  },
  loadMore: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 44,
    justifyContent: "center",
    marginTop: spacing.sm
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: "600"
  },
  pressed: {
    opacity: 0.7
  },
  progressFill: {
    borderRadius: radius.full,
    height: 6
  },
  progressTrack: {
    borderRadius: radius.full,
    height: 6,
    overflow: "hidden"
  },
  ratingPill: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  ratingText: {
    fontSize: 12,
    fontWeight: "700"
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64
  },
  rowMeta: {
    fontSize: 12,
    fontWeight: "500"
  },
  rowMetaLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  rowStatus: {
    fontWeight: "600"
  },
  rowText: {
    flex: 1,
    gap: 3,
    minWidth: 0
  },
  rowTitle: {
    ...typography.body
  },
  search: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    height: 44,
    paddingHorizontal: 14
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 0
  },
  section: {
    gap: spacing.sm
  },
  sectionAction: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2
  },
  sectionActionText: {
    fontSize: 13,
    fontWeight: "600"
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  watchedButton: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: 6,
    height: 36,
    justifyContent: "center"
  },
  watchedButtonText: {
    fontSize: 13,
    fontWeight: "600"
  }
});

function ImportSheet({
  loading,
  onClose,
  onImport,
  visible
}: {
  loading: boolean;
  onClose: () => void;
  onImport: (file: WatchlistImportFile, mediaType: MediaType) => void;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [mediaType, setMediaType] = useState<MediaType>("ANIME");

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false, type: "*/*" });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    onImport({ file: asset.file, mimeType: asset.mimeType, name: asset.name, uri: asset.uri }, mediaType);
  };

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <SheetHeader kicker="Watchlist" title="Importieren" onClose={onClose} />

        <Text style={[styles.importHint, { color: colors.muted }]}>
          Wähle den Notion Export (ZIP oder CSV) oder eine JSON Datei. Titel, Status, Rating, Genres und Cover-Links werden übernommen, das Abschlussdatum landet in den Notizen.
          Was schon in der Liste ist, wird nicht doppelt angelegt, bekommt aber fehlende Genres und Cover.
        </Text>

        <InputGroup label="Typ für alle importierten Einträge">
          <OptionRow getColors={(value) => mediaBadgeColors[value]} onChange={setMediaType} options={mediaOptions} value={mediaType} />
        </InputGroup>

        <PrimaryButton loading={loading} onPress={pickFile}>
          Datei auswählen
        </PrimaryButton>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function FilterSheet({
  activeGenre,
  genreOptions,
  mediaLabel,
  onClose,
  onGenreChange,
  onManageGenres,
  visible
}: {
  activeGenre: string | null;
  genreOptions: [string, number][];
  mediaLabel: string;
  onClose: () => void;
  onGenreChange: (genre: string | null) => void;
  onManageGenres: () => void;
  visible: boolean;
}) {
  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <SheetHeader kicker="Watchlist" title="Genre filtern" onClose={onClose} />

        <InputGroup label={`Genres · ${mediaLabel}`}>
          <ChipRow>
            <Chip active={!activeGenre} label="Alle Genres" onPress={() => onGenreChange(null)} />
            {genreOptions.map(([genre, count]) => (
              <Chip
                active={activeGenre === genre}
                count={count}
                key={genre}
                label={genre}
                onPress={() => onGenreChange(activeGenre === genre ? null : genre)}
              />
            ))}
            <Chip label="+ Genre" onPress={onManageGenres} />
          </ChipRow>
        </InputGroup>

        <PrimaryButton onPress={onClose}>Fertig</PrimaryButton>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function CoverField({ form, onChange }: { form: WatchItemForm; onChange: (form: WatchItemForm) => void }) {
  const colors = useThemeColors();
  const [busy, setBusy] = useState(false);
  const uploaded = isUploadedCover(form.coverUrl);
  const hasCover = Boolean(form.coverUpload || form.coverUrl.trim());

  const pickImage = async () => {
    setBusy(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [2, 3], mediaTypes: ["images"], quality: 1 });
      if (result.canceled || !result.assets[0]) return;

      // Phone photos are several MB. A cover only needs a small version, which keeps the lists fast.
      const small = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 600 } }], {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG
      });
      onChange({ ...form, coverUpload: { mimeType: "image/jpeg", name: "cover.jpg", uri: small.uri }, coverUrl: "" });
    } catch (error) {
      Alert.alert("Bild konnte nicht geladen werden", error instanceof Error ? error.message : "Fehler");
    } finally {
      setBusy(false);
    }
  };

  const previewUri = form.coverUpload?.uri;
  const previewUrl = form.coverUrl.trim();

  return (
    <View style={styles.coverField}>
      {previewUri || /^https?:\/\//i.test(previewUrl) || uploaded ? (
        <CoverImage coverUrl={previewUrl} style={[styles.coverPreview, { backgroundColor: colors.input }]} uri={previewUri} />
      ) : null}

      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onChangeText={(value) => onChange({ ...form, coverUpload: null, coverUrl: value })}
        placeholder={uploaded || form.coverUpload ? "Eigenes Bild gewählt, oder Link einfügen" : "Link zu einem Bild einfügen"}
        placeholderTextColor={colors.muted}
        style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
        value={uploaded ? "" : form.coverUrl}
      />

      <View style={styles.optionRow}>
        <Pressable
          disabled={busy}
          onPress={pickImage}
          style={[styles.optionButton, { backgroundColor: colors.accentSoft, borderColor: colors.primary, opacity: busy ? 0.6 : 1 }]}
        >
          {busy ? <ActivityIndicator color={colors.accentText} size="small" /> : <Upload color={colors.accentText} size={14} />}
          <Text style={[styles.optionText, { color: colors.accentText }]}>Bild hochladen</Text>
        </Pressable>
        {hasCover ? (
          <Pressable
            onPress={() => onChange({ ...form, coverUpload: null, coverUrl: "" })}
            style={[styles.optionButton, { backgroundColor: colors.input, borderColor: colors.border }]}
          >
            <Trash2 color={colors.dangerText} size={14} />
            <Text style={[styles.optionText, { color: colors.dangerText }]}>Entfernen</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function GenreManageSheet({
  genresByType,
  initialType,
  loading,
  onAdd,
  onClose,
  onRemove,
  usage,
  visible
}: {
  genresByType: Record<MediaType, string[]>;
  initialType: MediaType;
  loading: boolean;
  onAdd: (name: string, mediaType: MediaType) => void;
  onClose: () => void;
  onRemove: (name: string, mediaType: MediaType) => void;
  usage: Map<string, number>;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (visible) setMediaType(initialType);
  }, [initialType, visible]);

  const genres = genresByType[mediaType];
  const name = draft.trim();
  const exists = genres.some((genre) => genre.toLowerCase() === name.toLowerCase());

  const submit = () => {
    if (!name || exists) return;
    onAdd(name, mediaType);
    setDraft("");
  };

  const confirmRemove = (genre: string) => {
    const count = usage.get(`${mediaType}:${genre}`) ?? 0;
    Alert.alert(
      `${genre} löschen?`,
      count ? `Das Genre wird auch bei ${count} ${count === 1 ? "Eintrag" : "Einträgen"} entfernt.` : "Das Genre wird aus der Liste entfernt.",
      [
        { style: "cancel", text: "Abbrechen" },
        { onPress: () => onRemove(genre, mediaType), style: "destructive", text: "Löschen" }
      ]
    );
  };

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <SheetHeader kicker="Watchlist" title="Genres" onClose={onClose} />

        <InputGroup label="Typ">
          <OptionRow getColors={(value) => mediaBadgeColors[value]} onChange={setMediaType} options={mediaOptions} value={mediaType} />
        </InputGroup>

        <InputGroup label="Neues Genre">
          <View style={styles.genreAddRow}>
            <TextInput
              autoCapitalize="words"
              onChangeText={setDraft}
              onSubmitEditing={submit}
              placeholder="z.B. Isekai"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              style={[styles.textInput, styles.genreAddInput, { backgroundColor: colors.input, color: colors.text }]}
              value={draft}
            />
            <IconButton accessibilityLabel="Genre hinzufügen" icon={Plus} onPress={submit} />
          </View>
          {exists ? <Text style={[styles.importHint, { color: colors.muted }]}>Dieses Genre gibt es schon.</Text> : null}
        </InputGroup>

        <InputGroup label={`${mediaLabels[mediaType]} Genres · ${genres.length}`}>
          {genres.length ? (
            <View style={styles.genreList}>
              {genres.map((genre) => (
                <View key={genre} style={[styles.genreListRow, { backgroundColor: colors.input }]}>
                  <Text numberOfLines={1} style={[styles.genreListName, { color: colors.text }]}>
                    {genre}
                  </Text>
                  <Text style={[styles.genreListCount, { color: colors.muted }]}>{usage.get(`${mediaType}:${genre}`) ?? 0}</Text>
                  <Pressable accessibilityLabel={`${genre} löschen`} disabled={loading} hitSlop={10} onPress={() => confirmRemove(genre)}>
                    <Trash2 color={colors.dangerText} size={17} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.importHint, { color: colors.muted }]}>Noch keine Genres. Lege oben das erste an.</Text>
          )}
        </InputGroup>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function GenreField({ genres, onChange, suggestions }: { genres: string[]; onChange: (genres: string[]) => void; suggestions: string[] }) {
  const colors = useThemeColors();
  const [draft, setDraft] = useState("");

  const has = (genre: string) => genres.some((entry) => entry.toLowerCase() === genre.toLowerCase());
  const add = (value: string) => {
    const genre = value.trim();
    if (genre && !has(genre)) onChange([...genres, genre]);
    setDraft("");
  };
  const remove = (genre: string) => onChange(genres.filter((entry) => entry !== genre));

  const open = suggestions.filter((genre) => !has(genre) && genre.toLowerCase().includes(draft.trim().toLowerCase()));

  return (
    <View style={styles.genreField}>
      {genres.length ? (
        <View style={styles.optionRow}>
          {genres.map((genre) => (
            <Pressable
              accessibilityLabel={`${genre} entfernen`}
              key={genre}
              onPress={() => remove(genre)}
              style={[styles.optionButton, { backgroundColor: colors.accentSoft, borderColor: colors.primary }]}
            >
              <Text style={[styles.optionText, { color: colors.accentText }]}>{genre}</Text>
              <X color={colors.accentText} size={13} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <TextInput
        autoCapitalize="words"
        onChangeText={setDraft}
        onSubmitEditing={() => add(draft)}
        placeholder="Genre suchen oder neu anlegen..."
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
        value={draft}
      />

      <View style={styles.optionRow}>
        {draft.trim() && !has(draft) && !suggestions.some((genre) => genre.toLowerCase() === draft.trim().toLowerCase()) ? (
          <Pressable onPress={() => add(draft)} style={[styles.optionButton, { backgroundColor: colors.input, borderColor: colors.primary }]}>
            <Plus color={colors.primary} size={13} />
            <Text style={[styles.optionText, { color: colors.primary }]}>{`"${draft.trim()}" anlegen`}</Text>
          </Pressable>
        ) : null}
        {open.slice(0, 12).map((genre) => (
          <Pressable key={genre} onPress={() => add(genre)} style={[styles.optionButton, { backgroundColor: colors.input, borderColor: colors.border }]}>
            <Text style={[styles.optionText, { color: colors.textSoft }]}>{genre}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function WatchItemFormSheet({
  form,
  genreSuggestions,
  loading,
  lookup = false,
  onChange,
  onClose,
  onSubmit,
  submitLabel,
  title,
  visible
}: {
  form: WatchItemForm;
  genreSuggestions: Record<MediaType, string[]>;
  loading: boolean;
  /** Shows the online search for movies, series and anime under the title. */
  lookup?: boolean;
  onChange: Dispatch<SetStateAction<WatchItemForm>>;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  title: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const canSubmit = form.title.trim().length > 0;
  /** Title of the picked search result. The results stay hidden until the title is changed again. */
  const [pickedTitle, setPickedTitle] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (visible) setPickedTitle(null);
  }, [visible]);

  const pickResult = async (result: WatchLookupResult) => {
    setPickedTitle(result.title);
    onChange((current) => formFromLookup(current, result));
    if (!result.needsDetails) return;

    setDetailsLoading(true);
    try {
      const details = await watchlistApi.lookupDetails(token, result.id);
      // Only fill in what is still empty, the user may have typed something in the meantime.
      onChange((current) =>
        current.title !== result.title
          ? current
          : {
              ...current,
              genres: current.genres.length ? current.genres : details.genres,
              releaseDate: current.releaseDate || toDateInput(details.releaseDate)
            }
      );
    } catch {
      // Genres and date are optional, the entry can be saved without them.
    } finally {
      setDetailsLoading(false);
    }
  };

  const showLookup = lookup && form.title.trim() !== pickedTitle;

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <SheetHeader kicker="Watchlist" title={title} onClose={onClose} />

        <InputGroup label="Titel">
          <TextInput
            autoFocus
            onChangeText={(value) => onChange({ ...form, title: value })}
            placeholder="z.B. Dune: Part Three"
            placeholderTextColor={colors.muted}
            style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.title}
          />
          {showLookup ? <WatchLookupList onPick={pickResult} query={form.title} /> : null}
          {detailsLoading ? (
            <View style={styles.lookupHint}>
              <ActivityIndicator color={colors.muted} size="small" />
              <Text style={[styles.lookupHintText, { color: colors.muted }]}>Genres und Release Date werden geladen</Text>
            </View>
          ) : null}
        </InputGroup>

        <InputGroup label="Typ">
          <OptionRow
            getColors={(value) => mediaBadgeColors[value]}
            options={mediaOptions}
            value={form.mediaType}
            onChange={(mediaType) => onChange({ ...form, mediaType })}
          />
        </InputGroup>

        <InputGroup label="Status">
          <OptionRow
            getColors={(value) => statusBadgeColors[value]}
            options={statusOptions}
            value={form.status}
            onChange={(status) => onChange({ ...form, status })}
          />
        </InputGroup>

        <View style={styles.fieldRow}>
          <InputGroup label="Release Date" style={styles.rowField}>
            <CalendarDateField onChange={(value) => onChange({ ...form, releaseDate: value })} value={form.releaseDate} />
          </InputGroup>
          <InputGroup label="Rating" style={styles.smallField}>
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onChangeText={(value) => onChange({ ...form, rating: value.replace(/\D/g, "") })}
              placeholder="1-10"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.centerInput, { backgroundColor: colors.input, color: colors.text }]}
              value={form.rating}
            />
          </InputGroup>
        </View>

        <InputGroup label="Genres">
          <GenreField genres={form.genres} onChange={(genres) => onChange({ ...form, genres })} suggestions={genreSuggestions[form.mediaType]} />
        </InputGroup>

        <InputGroup label="Cover">
          <CoverField form={form} onChange={onChange} />
        </InputGroup>

        <InputGroup label="Plattform">
          <TextInput
            onChangeText={(value) => onChange({ ...form, platform: value })}
            placeholder="Netflix, Crunchyroll, Kino..."
            placeholderTextColor={colors.muted}
            style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.platform}
          />
        </InputGroup>

        <InputGroup label="Notizen">
          <TextInput
            multiline
            onChangeText={(value) => onChange({ ...form, notes: value })}
            placeholder="Kurze Notiz..."
            placeholderTextColor={colors.muted}
            style={[styles.textArea, { backgroundColor: colors.input, color: colors.text }]}
            textAlignVertical="top"
            value={form.notes}
          />
        </InputGroup>

        <Pressable
          disabled={!canSubmit || loading}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.submitButton,
            {
              backgroundColor: colors.primary,
              opacity: !canSubmit || loading ? 0.45 : pressed ? 0.78 : 1
            }
          ]}
        >
          {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Save color="#FFFFFF" size={18} />}
          <Text style={styles.submitText}>{loading ? "Wird gespeichert" : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function WatchDetailSheet({
  episodeForms,
  item,
  loading,
  onAddEpisode,
  onAddSeason,
  onClose,
  onDelete,
  onDeleteEpisode,
  onDeleteSeason,
  onEdit,
  onEpisodeFormChange,
  onSeasonFormChange,
  onToggleEpisode,
  seasonForms
}: {
  episodeForms: Record<string, EpisodeForm>;
  item: WatchItem | null;
  loading: boolean;
  onAddEpisode: (season: WatchSeason) => void;
  onAddSeason: (item: WatchItem) => void;
  onClose: () => void;
  onDelete: (item: WatchItem) => void;
  onDeleteEpisode: (episode: WatchEpisode) => void;
  onDeleteSeason: (season: WatchSeason) => void;
  onEdit: (item: WatchItem) => void;
  onEpisodeFormChange: (seasonId: string, patch: Partial<EpisodeForm>) => void;
  onSeasonFormChange: (itemId: string, patch: Partial<SeasonForm>) => void;
  onToggleEpisode: (episode: WatchEpisode) => void;
  seasonForms: Record<string, SeasonForm>;
}) {
  const colors = useThemeColors();
  const [seasonFormOpen, setSeasonFormOpen] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTab>("GENERAL");
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setActiveDetailTab("GENERAL");
    setSeasonFormOpen(false);
  }, [item?.id, item?.mediaType]);

  useEffect(() => setCoverFailed(false), [item?.id, item?.coverUrl]);

  if (!item) return null;

  const showCover = Boolean(item.coverUrl) && !coverFailed;

  const progress = getProgress(item);
  const seasonForm = seasonForms[item.id] ?? emptySeasonForm;
  const showEpisodes = item.mediaType !== "MOVIE";

  return (
    <BottomSheet onClose={onClose} showHandle={!showCover} visible={Boolean(item)}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        {showCover && item.coverUrl ? (
          <CoverImage
            coverUrl={item.coverUrl}
            onError={() => setCoverFailed(true)}
            style={[styles.detailCover, { backgroundColor: colors.input }]}
          />
        ) : null}
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleBlock}>
            <Text style={[styles.detailKicker, { color: colors.muted }]}>{mediaLabels[item.mediaType]}</Text>
            <Text style={[styles.detailTitle, { color: colors.text }]}>{item.title}</Text>
          </View>
          <View style={styles.detailActions}>
            <Pressable onPress={() => onEdit(item)} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <Pencil color={colors.textSoft} size={15} />
            </Pressable>
            <Pressable disabled={loading} onPress={() => onDelete(item)} style={[styles.iconButton, { backgroundColor: colors.dangerSoft }]}>
              <Trash2 color={colors.danger} size={15} />
            </Pressable>
            <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <X color={colors.muted} size={15} />
            </Pressable>
          </View>
        </View>

        {showEpisodes ? (
          <View style={[styles.detailTabRow, { backgroundColor: colors.input }]}>
            <Pressable
              onPress={() => setActiveDetailTab("GENERAL")}
              style={[
                styles.detailTab,
                activeDetailTab === "GENERAL" && { backgroundColor: colors.card }
              ]}
            >
              <Text style={[styles.detailTabText, { color: activeDetailTab === "GENERAL" ? colors.text : colors.muted }]}>Allgemein</Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveDetailTab("SEASONS")}
              style={[
                styles.detailTab,
                activeDetailTab === "SEASONS" && { backgroundColor: colors.card }
              ]}
            >
              <Text style={[styles.detailTabText, { color: activeDetailTab === "SEASONS" ? colors.text : colors.muted }]}>Staffeln</Text>
            </Pressable>
          </View>
        ) : null}

        {activeDetailTab === "GENERAL" ? (
          <>
            <View style={styles.detailList}>
              <DetailListRow badgeColors={statusBadgeColors[item.status]} label="Status" value={statusLabels[item.status]} />
              <DetailListRow label="Typ" value={mediaLabels[item.mediaType]} />
              <DetailListRow label="Release Date" value={formatDate(item.releaseDate)} />
              <DetailListRow label="Rating" value={item.rating ? `${item.rating}/10` : "-"} />
              <DetailListRow label="Genres" value={item.genres?.length ? item.genres.join(", ") : "-"} />
              <DetailListRow label="Plattform" value={item.platform || "-"} />
              {showEpisodes ? <DetailListRow label="Folgen" value={`${progress.watched}/${progress.total}`} /> : null}
            </View>

            {item.notes ? (
              <View style={styles.detailCopy}>
                <Text style={[styles.detailNotes, { color: colors.textSoft }]}>{item.notes}</Text>
              </View>
            ) : null}
          </>
        ) : null}

        {showEpisodes && activeDetailTab === "SEASONS" ? (
          <>
            {item.seasons.length ? (
              item.seasons.map((season) => (
                <SeasonBlock
                  key={season.id}
                  episodeForm={episodeForms[season.id] ?? emptyEpisodeForm}
                  loading={loading}
                  onAddEpisode={() => onAddEpisode(season)}
                  onDeleteEpisode={onDeleteEpisode}
                  onDeleteSeason={() => onDeleteSeason(season)}
                  onEpisodeFormChange={(patch) => onEpisodeFormChange(season.id, patch)}
                  onToggleEpisode={onToggleEpisode}
                  season={season}
                />
              ))
            ) : (
              <Text style={[styles.emptySheetText, { color: colors.muted }]}>Noch keine Staffeln angelegt.</Text>
            )}

            {seasonFormOpen ? (
              <View style={[styles.optionalForm, { backgroundColor: colors.input }]}>
                <View style={styles.fieldRow}>
                  <TextInput
                    keyboardType="number-pad"
                    onChangeText={(value) => onSeasonFormChange(item.id, { seasonNumber: value.replace(/\D/g, "") })}
                    placeholder="S"
                    placeholderTextColor={colors.muted}
                    style={[styles.textInput, styles.seasonNumberInput, { backgroundColor: colors.card, color: colors.text }]}
                    value={seasonForm.seasonNumber}
                  />
                  <TextInput
                    onChangeText={(value) => onSeasonFormChange(item.id, { title: value })}
                    placeholder="Staffel Titel"
                    placeholderTextColor={colors.muted}
                    style={[styles.textInput, styles.rowField, { backgroundColor: colors.card, color: colors.text }]}
                    value={seasonForm.title}
                  />
                </View>
                <View style={styles.fieldRow}>
                  <CalendarDateField
                    containerStyle={[styles.rowField, { backgroundColor: colors.card }]}
                    onChange={(value) => onSeasonFormChange(item.id, { releaseDate: value })}
                    placeholder="Release wählen"
                    value={seasonForm.releaseDate}
                  />
                  <Pressable
                    disabled={!toNumber(seasonForm.seasonNumber) || loading}
                    onPress={() => {
                      onAddSeason(item);
                      setSeasonFormOpen(false);
                    }}
                    style={[styles.inlineAddButton, { backgroundColor: colors.primary, opacity: !toNumber(seasonForm.seasonNumber) ? 0.45 : 1 }]}
                  >
                    <Plus color="#FFFFFF" size={18} />
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={() => setSeasonFormOpen(true)} style={[styles.optionalAddButton, { backgroundColor: colors.input }]}>
                <Plus color={colors.primary} size={16} />
                <Text style={[styles.optionalAddText, { color: colors.primary }]}>Staffel hinzufügen</Text>
              </Pressable>
            )}
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function SeasonBlock({
  episodeForm,
  loading,
  onAddEpisode,
  onDeleteEpisode,
  onDeleteSeason,
  onEpisodeFormChange,
  onToggleEpisode,
  season
}: {
  episodeForm: EpisodeForm;
  loading: boolean;
  onAddEpisode: () => void;
  onDeleteEpisode: (episode: WatchEpisode) => void;
  onDeleteSeason: () => void;
  onEpisodeFormChange: (patch: Partial<EpisodeForm>) => void;
  onToggleEpisode: (episode: WatchEpisode) => void;
  season: WatchSeason;
}) {
  const colors = useThemeColors();
  const watched = season.episodes.filter((episode) => episode.watched).length;
  const [episodeFormOpen, setEpisodeFormOpen] = useState(false);

  return (
    <View style={[styles.seasonBlock, { borderColor: colors.border }]}>
      <View style={styles.seasonHeader}>
        <View style={styles.rowBody}>
          <Text style={[styles.seasonTitle, { color: colors.text }]}>
            S{season.seasonNumber}{season.title ? ` - ${season.title}` : ""}
          </Text>
          <Text style={[styles.seasonMeta, { color: colors.muted }]}>
            {watched}/{season.episodes.length} Episoden{season.releaseDate ? ` - ${formatDate(season.releaseDate)}` : ""}
          </Text>
        </View>
        <Pressable disabled={loading} onPress={onDeleteSeason} style={[styles.smallIconButton, { backgroundColor: colors.dangerSoft }]}>
          <Trash2 color={colors.danger} size={14} />
        </Pressable>
      </View>

      {season.episodes.map((episode) => (
        <EpisodeRow
          key={episode.id}
          episode={episode}
          onDelete={() => onDeleteEpisode(episode)}
          onToggle={() => onToggleEpisode(episode)}
        />
      ))}

      {episodeFormOpen ? (
        <View style={[styles.optionalForm, { backgroundColor: colors.input }]}>
          <View style={styles.fieldRow}>
            <TextInput
              keyboardType="number-pad"
              onChangeText={(value) => onEpisodeFormChange({ episodeNumber: value.replace(/\D/g, "") })}
              placeholder="E"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.seasonNumberInput, { backgroundColor: colors.card, color: colors.text }]}
              value={episodeForm.episodeNumber}
            />
            <TextInput
              onChangeText={(value) => onEpisodeFormChange({ title: value })}
              placeholder="Episode Titel"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.rowField, { backgroundColor: colors.card, color: colors.text }]}
              value={episodeForm.title}
            />
          </View>
          <View style={styles.fieldRow}>
            <CalendarDateField
              containerStyle={[styles.rowField, { backgroundColor: colors.card }]}
              onChange={(value) => onEpisodeFormChange({ releaseDate: value })}
              placeholder="Release wählen"
              value={episodeForm.releaseDate}
            />
            <Pressable
              disabled={!toNumber(episodeForm.episodeNumber) || loading}
              onPress={() => {
                onAddEpisode();
                setEpisodeFormOpen(false);
              }}
              style={[styles.inlineAddButton, { backgroundColor: colors.primary, opacity: !toNumber(episodeForm.episodeNumber) ? 0.45 : 1 }]}
            >
              <Plus color="#FFFFFF" size={18} />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setEpisodeFormOpen(true)} style={[styles.optionalAddButton, { backgroundColor: colors.input }]}>
          <Plus color={colors.primary} size={16} />
          <Text style={[styles.optionalAddText, { color: colors.primary }]}>Episode hinzufügen</Text>
        </Pressable>
      )}
    </View>
  );
}

function EpisodeRow({ episode, onDelete, onToggle }: { episode: WatchEpisode; onDelete: () => void; onToggle: () => void }) {
  const colors = useThemeColors();
  const StatusIcon = episode.watched ? CheckCircle2 : Circle;

  return (
    <View style={styles.episodeRow}>
      <Pressable hitSlop={8} onPress={onToggle}>
        <StatusIcon color={episode.watched ? colors.success : colors.muted} size={18} />
      </Pressable>
      <View style={styles.rowBody}>
        <Text numberOfLines={1} style={[styles.episodeTitle, { color: episode.watched ? colors.muted : colors.text }, episode.watched && styles.watchedText]}>
          E{episode.episodeNumber} - {episode.title}
        </Text>
        {episode.releaseDate ? <Text style={[styles.seasonMeta, { color: colors.muted }]}>{formatDate(episode.releaseDate)}</Text> : null}
      </View>
      <Pressable onPress={onDelete} style={[styles.smallIconButton, { backgroundColor: colors.dangerSoft }]}>
        <Trash2 color={colors.danger} size={14} />
      </Pressable>
    </View>
  );
}

function SheetHeader({ kicker, onClose, title }: { kicker: string; onClose: () => void; title: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.sheetHeader}>
      <View>
        <Text style={[styles.sheetKicker, { color: colors.muted }]}>{kicker}</Text>
        <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
      </View>
      <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
        <X color={colors.muted} size={15} />
      </Pressable>
    </View>
  );
}

function InputGroup({ children, label, style }: { children: React.ReactNode; label: string; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.inputGroup, style]}>
      <Text style={[styles.inputLabel, { color: colors.textSoft }]}>{label}</Text>
      {children}
    </View>
  );
}

function CalendarDateField({
  containerStyle,
  onChange,
  placeholder = "Datum wählen",
  value
}: {
  containerStyle?: StyleProp<ViewStyle>;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.calendarField, { backgroundColor: colors.input }, containerStyle]}
      >
        <Calendar color={value ? colors.primary : colors.muted} size={16} />
        <Text numberOfLines={1} style={[styles.calendarFieldText, { color: value ? colors.text : colors.muted }]}>
          {value ? formatDate(value) : placeholder}
        </Text>
        {value ? (
          <Pressable
            hitSlop={8}
            onPress={(event) => {
              event.stopPropagation();
              onChange("");
            }}
          >
            <X color={colors.muted} size={14} />
          </Pressable>
        ) : null}
      </Pressable>
      <DatePickerModal onChange={onChange} onClose={() => setOpen(false)} value={value} visible={open} />
    </>
  );
}

function DatePickerModal({
  onChange,
  onClose,
  value,
  visible
}: {
  onChange: (value: string) => void;
  onClose: () => void;
  value: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [visibleMonth, setVisibleMonth] = useState(() => parseDateInput(value));
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);

  useEffect(() => {
    if (visible) setVisibleMonth(parseDateInput(value));
  }, [value, visible]);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.calendarModalRoot}>
        <Pressable onPress={onClose} style={styles.calendarBackdrop} />
        <View style={[styles.calendarCard, { backgroundColor: colors.card }]}>
          <View style={styles.calendarHeader}>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, -1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronLeft color={colors.text} size={17} />
            </Pressable>
            <Text style={[styles.calendarTitle, { color: colors.text }]}>
              {visibleMonth.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}
            </Text>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, 1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronRight color={colors.text} size={17} />
            </Pressable>
          </View>

          <View style={styles.weekdayGrid}>
            {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((day) => (
              <Text key={day} style={[styles.weekdayText, { color: colors.muted }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {days.map((day) => {
              const selected = value === day.iso;
              const today = todayIso === day.iso;

              return (
                <Pressable
                  key={day.iso}
                  onPress={() => {
                    onChange(day.iso);
                    onClose();
                  }}
                  style={[
                    styles.calendarDay,
                    {
                      backgroundColor: selected ? colors.primary : today ? colors.accentSoft : "transparent",
                      opacity: day.inMonth ? 1 : 0.35
                    }
                  ]}
                >
                  <Text style={[styles.calendarDayText, { color: selected ? "#FFFFFF" : today ? colors.primary : colors.text }]}>
                    {day.date.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.calendarFooter, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                onChange("");
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.input }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.muted }]}>Leeren</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onChange(todayIso);
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.accentSoft }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.primary }]}>Heute</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function OptionRow<T extends string>({
  getColors,
  onChange,
  options,
  value
}: {
  getColors?: (value: T) => BadgeColors;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  const colors = useThemeColors();

  return (
    <View style={styles.optionRow}>
      {options.map((option) => {
        const active = option.value === value;
        const optionColors = getColors?.(option.value);
        const activeTextColor = optionColors?.text ?? colors.primary;
        const activeBackgroundColor = optionColors?.background ?? colors.accentSoft;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.optionButton,
              {
                backgroundColor: active ? activeBackgroundColor : colors.input,
                borderColor: active ? activeTextColor : colors.border
              }
            ]}
          >
            {active ? <Check color={activeTextColor} size={13} /> : null}
            <Text style={[styles.optionText, { color: active ? activeTextColor : colors.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function DetailListRow({ badgeColors, label, value }: { badgeColors?: BadgeColors; label: string; value: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.detailListRow}>
      <Text style={[styles.detailListLabel, { color: colors.muted }]}>{label}</Text>
      {badgeColors ? (
        <View style={[styles.statusBadge, { backgroundColor: badgeColors.background }]}>
          <Text style={[styles.statusBadgeText, { color: badgeColors.text }]}>{value}</Text>
        </View>
      ) : (
        <Text numberOfLines={1} style={[styles.detailListValue, { color: colors.text }]}>
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomSpacer: {
    height: 108
  },
  centerInput: {
    textAlign: "center"
  },
  calendarBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.36)"
  },
  calendarCard: {
    borderRadius: 24,
    elevation: 10,
    padding: 16,
    shadowColor: "#000000",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "88%"
  },
  calendarDay: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: "14.285%"
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: "700"
  },
  calendarField: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 9,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  calendarFieldText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600"
  },
  calendarFooter: {
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    paddingTop: 12
  },
  calendarFooterButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    height: 42,
    justifyContent: "center"
  },
  calendarFooterText: {
    fontSize: 13,
    fontWeight: "700"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14
  },
  calendarModalRoot: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  calendarNav: {
    alignItems: "center",
    borderRadius: 13,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  calendarTitle: {
    fontSize: 17,
    fontWeight: "700",
    textTransform: "capitalize"
  },
  detailActions: {
    flexDirection: "row",
    gap: 8
  },
  detailCopy: {
    gap: 6
  },
  detailCover: {
    height: 200,
    marginHorizontal: -20
  },
  detailHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  detailKicker: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  detailList: {
    gap: 10
  },
  detailListLabel: {
    fontSize: 13,
    fontWeight: "600"
  },
  detailListRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 28
  },
  detailListValue: {
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1
  },
  detailNotes: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20
  },
  detailTab: {
    alignItems: "center",
    borderRadius: 13,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12
  },
  detailTabRow: {
    borderRadius: 16,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  detailTabText: {
    fontSize: 13,
    fontWeight: "700"
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 30
  },
  detailTitleBlock: {
    flex: 1,
    gap: 2
  },
  emptyIcon: {
    alignItems: "center",
    borderRadius: 24,
    height: 64,
    justifyContent: "center",
    marginBottom: 2,
    width: 64
  },
  emptySheetText: {
    fontSize: 14,
    fontWeight: "600"
  },
  emptyState: {
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 56
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700"
  },
  episodeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 36
  },
  episodeTitle: {
    fontSize: 14,
    fontWeight: "600"
  },
  fieldRow: {
    flexDirection: "row",
    gap: 10
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  inlineAddButton: {
    alignItems: "center",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    width: 50
  },
  inputGroup: {
    gap: 8
  },
  coverField: {
    gap: 10
  },
  coverPreview: {
    alignSelf: "flex-start",
    borderRadius: 12,
    height: 138,
    width: 92
  },
  genreAddInput: {
    flex: 1
  },
  genreAddRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  genreList: {
    gap: 8
  },
  genreListCount: {
    fontSize: 13,
    fontWeight: "600"
  },
  genreListName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600"
  },
  genreListRow: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14
  },
  genreField: {
    gap: 10
  },
  importHint: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "700"
  },
  lookupHint: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  lookupHintText: {
    ...typography.meta
  },
  list: {
    flex: 1
  },
  optionButton: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  optionText: {
    fontSize: 13,
    fontWeight: "700"
  },
  optionalAddButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 999,
    flexDirection: "row",
    gap: 7,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  optionalAddText: {
    fontSize: 13,
    fontWeight: "700"
  },
  optionalForm: {
    borderRadius: 18,
    gap: 10,
    padding: 10
  },
  root: {
    flex: 1,
    gap: 12
  },
  rowBody: {
    flex: 1,
    minWidth: 0
  },
  rowField: {
    flex: 1,
    minWidth: 0
  },
  seasonBlock: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  seasonHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  seasonMeta: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2
  },
  seasonNumberInput: {
    textAlign: "center",
    width: 58
  },
  seasonTitle: {
    fontSize: 15,
    fontWeight: "700"
  },
  sheetContent: {
    gap: 16,
    paddingBottom: 24,
    paddingHorizontal: 20
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sheetKicker: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 31
  },
  smallField: {
    width: 88
  },
  smallIconButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  submitButton: {
    alignItems: "center",
    borderRadius: 17,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700"
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700"
  },
  textArea: {
    borderRadius: 16,
    fontSize: 15,
    fontWeight: "600",
    minHeight: 92,
    padding: 14
  },
  textInput: {
    borderRadius: 16,
    fontSize: 15,
    fontWeight: "600",
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  watchedText: {
    textDecorationLine: "line-through"
  },
  weekdayGrid: {
    flexDirection: "row",
    marginBottom: 8
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    width: "14.285%"
  }
});
