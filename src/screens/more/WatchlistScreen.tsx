import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { SafeArea } from "../../components/ui/SafeArea";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Fab } from "../../components/ui/Fab";
import { LayoutGrid, List, Search, SlidersHorizontal, Upload, X } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SearchField } from "../../components/ui/SearchField";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { WatchDetailSheet } from "../../components/watchlist/WatchDetailSheet";
import { GenreFilterSheet, GenreManageSheet } from "../../components/watchlist/WatchGenreSheets";
import { WatchImportSheet } from "../../components/watchlist/WatchImportSheet";
import { WatchItemFormSheet } from "../../components/watchlist/WatchItemFormSheet";
import { PAGE_SIZE, ViewMode, WatchlistList } from "../../components/watchlist/WatchlistList";
import { emptyItemForm, formFromItem, WatchItemForm } from "../../components/watchlist/watchForm";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { useWatchlistActions, useWatchlistData } from "../../hooks/useWatchlist";
import { WatchItem } from "../../types";
import { mediaLabels, mediaOptions, toApiDate, toNumber } from "../../utils/watchlist";
import { buildWatchlistView, MediaFilter } from "../../utils/watchlistView";
import { useRememberedState } from "../../hooks/useRememberedState";
import { useLinkAction } from "../../hooks/useLinkAction";

const mediaChips: { label: string; value: MediaFilter }[] = [{ label: "Alle", value: "ALL" }, ...mediaOptions];

/** Watchlist: "Weiter schauen", "Demnächst" and the library on one page, filtered by media chips. */
export function WatchlistScreen({ navigation, route }: { navigation?: { goBack(): void }; route?: { params?: { create?: boolean } } }) {
  const badges = useWatchBadges();
  // The library mounts after the slide into the screen, the header and a placeholder show up first.
  const settled = useAfterTransition();
  const { genres, items } = useWatchlistData();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [media, setMedia] = useRememberedState<MediaFilter>("watchlist.media", "ALL");
  const [genre, setGenre] = useState<string | null>(null);
  const [viewMode, setViewMode] = useRememberedState<ViewMode>("watchlist.view", "GRID");
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [createOpen, setCreateOpen] = useState(false);
  const params = route?.params;
  // The long press on the Heute widget opens the form right away.
  useLinkAction(params?.create ? params : null, () => setCreateOpen(true));
  const [importOpen, setImportOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [createForm, setCreateForm] = useState<WatchItemForm>(emptyItemForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<WatchItem | null>(null);
  const [editForm, setEditForm] = useState<WatchItemForm>(emptyItemForm);

  const actions = useWatchlistActions({
    onCreated: () => {
      setCreateForm(emptyItemForm);
      setCreateOpen(false);
    },
    onImported: () => setImportOpen(false),
    onRemoved: () => setSelectedId(null),
    onUpdated: () => setEditingItem(null)
  });

  const allItems = useMemo(() => items.data ?? [], [items.data]);
  const view = useMemo(() => buildWatchlistView(allItems, genres.data ?? [], { genre, media, query }), [allItems, genre, genres.data, media, query]);
  const selectedItem = allItems.find((item) => item.id === selectedId) ?? null;
  const hasMore = view.visibleItems.length > visibleCount;
  const watchingCount = allItems.filter((item) => item.status === "WATCHING").length;

  // A new filter, search or view starts again at the first page.
  useEffect(() => setVisibleCount(PAGE_SIZE), [media, query, view.selectedGenre, viewMode]);

  const loadMore = useCallback(() => {
    if (hasMore) setVisibleCount((count) => count + PAGE_SIZE);
  }, [hasMore]);

  const selectItem = useCallback((item: WatchItem) => setSelectedId(item.id), []);

  if (items.isLoading) return <StateView title="Watchlist wird geladen" type="loading" />;
  if (items.isError && !items.data) return <StateView actionLabel="Erneut versuchen" message={items.error.message} onAction={() => items.refetch()} title="Watchlist konnte nicht geladen werden" type="error" />;

  const header = (
    <View className="gap-4 pb-4">
      <ScreenHeader
        actions={
          <>
            <IconButton accessibilityLabel={searchOpen ? "Suche schließen" : "Suchen"} active={searchOpen} icon={searchOpen ? X : Search} onPress={() => { setSearchOpen((open) => !open); setQuery(""); }} tone="plain" />
            <IconButton accessibilityLabel={viewMode === "LIST" ? "Rasteransicht" : "Listenansicht"} icon={viewMode === "LIST" ? LayoutGrid : List} onPress={() => setViewMode((mode) => (mode === "LIST" ? "GRID" : "LIST"))} tone="plain" />
          </>
        }
        onBack={() => navigation?.goBack()}
        subtitle={`${allItems.length} Einträge${watchingCount ? `, ${watchingCount} am Schauen` : ""}`}
        title="Watchlist"
      />
      <StaleNotice query={items} />
      {searchOpen ? <SearchField autoFocus onChangeText={setQuery} placeholder="Titel suchen" value={query} /> : null}
      <ChipRow>
        {mediaChips.map((chip) => (
          <Chip active={media === chip.value} count={view.counts[chip.value]} dotColor={chip.value === "ALL" ? undefined : badges.media[chip.value].text} key={chip.value} label={chip.label} onPress={() => setMedia(chip.value)} />
        ))}
        <Chip active={Boolean(view.selectedGenre)} icon={SlidersHorizontal} label={view.selectedGenre ?? "Genre"} onPress={() => setFilterOpen(true)} />
      </ChipRow>
    </View>
  );

  return (
    <>
      <SafeArea className="flex-1 bg-paper">
        {settled ? (
          <WatchlistList
            footer={
              <View className="items-center gap-2">
                {hasMore ? (
                  <Button onPress={loadMore} variant="secondary">{`Mehr anzeigen, ${view.visibleItems.length - visibleCount} weitere`}</Button>
                ) : null}
                <Button icon={Upload} onPress={() => setImportOpen(true)} size="sm" variant="ghost">
                  Aus Datei importieren
                </Button>
              </View>
            }
            header={header}
            markingIds={actions.markingIds}
            onLoadMore={loadMore}
            onMarkWatched={(episode) => actions.setWatched.mutate({ episode, watched: true })}
            onOpenCreate={() => setCreateOpen(true)}
            onRefresh={() => items.refetch()}
            onSelect={selectItem}
            onToggleUpcoming={() => setShowAllUpcoming((value) => !value)}
            searching={Boolean(query.trim())}
            showAllUpcoming={showAllUpcoming}
            view={view}
            viewMode={viewMode}
            visibleCount={visibleCount}
          />
        ) : (
          <View className="px-4">
            {header}
            <SkeletonRows count={4} />
          </View>
        )}
        <View className="absolute inset-x-4 bottom-4">
          <Fab label="Eintrag" onPress={() => setCreateOpen(true)} />
        </View>
      </SafeArea>

      <GenreFilterSheet
        activeGenre={view.selectedGenre}
        genreOptions={view.genreOptions}
        mediaLabel={media === "ALL" ? "Alle Typen" : mediaLabels[media]}
        onClose={() => setFilterOpen(false)}
        onGenreChange={setGenre}
        onManageGenres={() => {
          setFilterOpen(false);
          setGenresOpen(true);
        }}
        visible={filterOpen}
      />

      <GenreManageSheet
        genresByType={view.genresByType}
        initialType={media === "ALL" ? "ANIME" : media}
        loading={actions.addGenre.isPending || actions.removeGenre.isPending}
        onAdd={(name, mediaType) => actions.addGenre.mutate({ mediaType, name })}
        onClose={() => setGenresOpen(false)}
        onRemove={(name, mediaType) => actions.removeGenre.mutate({ mediaType, name })}
        usage={view.genreUsage}
        visible={genresOpen}
      />

      <WatchImportSheet loading={actions.importFile.isPending} onClose={() => setImportOpen(false)} onImport={(file, mediaType) => actions.importFile.mutate({ file, mediaType })} visible={importOpen} />

      <WatchItemFormSheet
        form={createForm}
        genreSuggestions={view.genresByType}
        loading={actions.create.isPending}
        lookup
        onChange={setCreateForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => actions.create.mutate(createForm)}
        submitLabel="Eintrag anlegen"
        title="Neuer Eintrag"
        visible={createOpen}
      />

      <WatchItemFormSheet
        form={editForm}
        genreSuggestions={view.genresByType}
        loading={actions.update.isPending}
        onChange={setEditForm}
        onClose={() => setEditingItem(null)}
        onSubmit={() => editingItem && actions.update.mutate({ form: editForm, item: editingItem })}
        submitLabel="Änderungen speichern"
        title="Eintrag bearbeiten"
        visible={Boolean(editingItem)}
      />

      <WatchDetailSheet
        busy={actions.addSeason.isPending || actions.addEpisode.isPending}
        item={selectedItem}
        linking={actions.link.isPending}
        onAddEpisode={(season, form) => {
          const episodeNumber = toNumber(form.episodeNumber);
          if (episodeNumber) actions.addEpisode.mutate({ input: { episodeNumber, releaseDate: toApiDate(form.releaseDate), title: form.title.trim() || undefined }, seasonId: season.id });
        }}
        onAddSeason={(item, form) => {
          const seasonNumber = toNumber(form.seasonNumber);
          if (seasonNumber) actions.addSeason.mutate({ input: { releaseDate: toApiDate(form.releaseDate), seasonNumber, title: form.title.trim() || undefined }, itemId: item.id });
        }}
        onChangeStatus={(item, status) => actions.setStatus.mutate({ item, status })}
        onClose={() => setSelectedId(null)}
        onDelete={actions.remove}
        onEdit={(item) => {
          setEditForm(formFromItem(item));
          setEditingItem(item);
        }}
        onLink={(item, result, onLinked) => actions.link.mutate({ item, result }, { onSuccess: onLinked })}
        onRemoveEpisode={(episode) => actions.removeEpisode.mutate(episode)}
        onRemoveSeason={(season) => actions.removeSeason.mutate(season)}
        onSetAutoSync={(item, autoSync) => actions.setAutoSync.mutate({ autoSync, item })}
        onSetWatched={(episode, watched) => actions.setWatched.mutate({ episode, watched })}
        onSyncNow={(item) => actions.syncNow.mutate(item)}
        syncing={actions.syncNow.isPending}
      />
    </>
  );
}
