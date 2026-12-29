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
import { WatchlistList } from "../../components/watchlist/WatchlistList";
import { WatchlistSheets } from "../../components/watchlist/WatchlistSheets";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { mediaOptions } from "../../utils/watchlist";
import { MediaFilter } from "../../utils/watchlistView";
import { useWatchlistScreen } from "./useWatchlistScreen";

const mediaChips: { label: string; value: MediaFilter }[] = [{ label: "Alle", value: "ALL" }, ...mediaOptions];

/** Watchlist: "Weiter schauen", "Demnächst" and the library on one page, filtered by media chips. */
export function WatchlistScreen({ navigation, route }: { navigation?: { goBack(): void }; route?: { params?: { create?: boolean } } }) {
  const badges = useWatchBadges();
  // The library mounts after the slide into the screen, the header and a placeholder show up first.
  const settled = useAfterTransition();
  const screen = useWatchlistScreen(route?.params);
  const { actions, allItems, hasMore, items, loadMore, media, query, searchOpen, selectItem, setCreateOpen, setFilterOpen, setImportOpen, setMedia, setQuery, setSearchOpen, setShowAllUpcoming, setViewMode, showAllUpcoming, view, viewMode, visibleCount, watchingCount } = screen;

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

      <WatchlistSheets screen={screen} />
    </>
  );
}
