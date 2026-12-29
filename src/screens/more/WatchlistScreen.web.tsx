import { View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Plus, SlidersHorizontal, Tv, Upload } from "../../components/ui/icons";
import { SearchField } from "../../components/ui/SearchField";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { ContinueCard, GridTile, WatchListRow, GroupRow } from "../../components/watchlist/WatchRows";
import { WatchlistSheets } from "../../components/watchlist/WatchlistSheets";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { mediaOptions } from "../../utils/watchlist";
import { MediaFilter } from "../../utils/watchlistView";
import { useWatchlistScreen } from "./useWatchlistScreen";

const PAGE_WIDTH = 1240;
/** Entries of "Demnächst" shown before "Alle". */
const UPCOMING_PREVIEW = 3;
const CARDS = { display: "flex", flexWrap: "wrap", gap: 12 } as const;
const GRID = { display: "grid", gap: "16px 14px", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" } as const;
const mediaChips: { label: string; value: MediaFilter }[] = [{ label: "Alle", value: "ALL" }, ...mediaOptions];

function Heading({ count, title }: { count: number; title: string }) {
  return (
    <Text accessibilityRole="header" variant="h6">
      {title}{" "}
      <Text tabular tone="muted" variant="h6">
        {count}
      </Text>
    </Text>
  );
}

/** Watchlist in the Windows app: what is running on top, the library as a grid of covers, details in the side panel. */
export function WatchlistScreen({ route }: { route?: { params?: { create?: boolean } } }) {
  const badges = useWatchBadges();
  const screen = useWatchlistScreen(route?.params);
  const { actions, allItems, hasMore, items, loadMore, media, query, selectItem, setCreateOpen, setFilterOpen, setImportOpen, setMedia, setQuery, setShowAllUpcoming, showAllUpcoming, view, visibleCount, watchingCount } = screen;

  if (items.isLoading) return <StateView title="Watchlist wird geladen" type="loading" />;
  if (items.isError && !items.data) return <StateView actionLabel="Erneut versuchen" message={items.error.message} onAction={() => items.refetch()} title="Watchlist konnte nicht geladen werden" type="error" />;

  const upcoming = showAllUpcoming ? view.upcomingItems : view.upcomingItems.slice(0, UPCOMING_PREVIEW);

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => items.refetch()}>
      <PageHeader
        actions={
          <>
            <View className="w-60">
              <SearchField onChangeText={setQuery} placeholder="Titel suchen" value={query} />
            </View>
            <Button icon={Upload} onPress={() => setImportOpen(true)} size="sm" variant="ghost">
              Importieren
            </Button>
            <Button icon={Plus} onPress={() => setCreateOpen(true)} size="sm">
              Eintrag
            </Button>
          </>
        }
        subtitle={`${allItems.length} Einträge${watchingCount ? `, ${watchingCount} am Schauen` : ""}`}
        title="Watchlist"
      />
      <StaleNotice query={items} />

      <ChipRow>
        {mediaChips.map((chip) => (
          <Chip active={media === chip.value} count={view.counts[chip.value]} dotColor={chip.value === "ALL" ? undefined : badges.media[chip.value].text} key={chip.value} label={chip.label} onPress={() => setMedia(chip.value)} />
        ))}
        <Chip active={Boolean(view.selectedGenre)} icon={SlidersHorizontal} label={view.selectedGenre ?? "Genre"} onPress={() => setFilterOpen(true)} />
      </ChipRow>

      {view.continueItems.length ? (
        <View className="gap-2.5">
          <Heading count={view.continueItems.length} title="Weiter schauen" />
          <div style={CARDS}>
            {view.continueItems.map((item) => (
              <ContinueCard item={item} key={item.id} markingIds={actions.markingIds} onMarkWatched={(episode) => actions.setWatched.mutate({ episode, watched: true })} onPress={selectItem} />
            ))}
          </div>
        </View>
      ) : null}

      {upcoming.length ? (
        <View className="gap-2.5">
          <View className="flex-row items-center gap-3">
            <Heading count={view.upcomingItems.length} title="Demnächst" />
            {view.upcomingItems.length > UPCOMING_PREVIEW ? (
              <Button onPress={() => setShowAllUpcoming((value) => !value)} size="sm" variant="ghost">
                {showAllUpcoming ? "Weniger" : `Alle ${view.upcomingItems.length}`}
              </Button>
            ) : null}
          </View>
          <View>
            {upcoming.map((item, index) => (
              <GroupRow first={index === 0} key={item.id} last={index === upcoming.length - 1}>
                <WatchListRow item={item} onPress={selectItem} />
              </GroupRow>
            ))}
          </View>
        </View>
      ) : null}

      {view.visibleItems.length ? (
        <View className="gap-2.5">
          <Heading count={view.visibleItems.length} title="Alle Titel" />
          <div style={GRID}>
            {view.visibleItems.slice(0, visibleCount).map((item) => (
              <div key={item.id} style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <GridTile item={item} onPress={selectItem} />
              </div>
            ))}
          </div>
          {hasMore ? (
            <View className="items-center">
              <Button onPress={loadMore} variant="secondary">{`Mehr anzeigen, ${view.visibleItems.length - visibleCount} weitere`}</Button>
            </View>
          ) : null}
        </View>
      ) : (
        <StateView
          actionLabel={query.trim() ? undefined : "Eintrag anlegen"}
          icon={Tv}
          message={query.trim() ? "Kein Titel passt zu deiner Suche." : "Lege deinen ersten Film, deine erste Serie oder deinen ersten Anime an."}
          onAction={query.trim() ? undefined : () => setCreateOpen(true)}
          title={query.trim() ? "Nichts gefunden" : "Noch keine Einträge"}
        />
      )}

      <WatchlistSheets beside screen={screen} />
    </Screen>
  );
}
