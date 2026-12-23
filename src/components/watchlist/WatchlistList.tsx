import { ReactElement, useMemo } from "react";
import { FlatList, ScrollView, View } from "react-native";
import { usePullRefreshControl } from "../../hooks/usePullRefreshControl";
import { WatchEpisode, WatchItem } from "../../types";
import { mediaLabels } from "../../utils/watchlist";
import { WatchlistView } from "../../utils/watchlistView";
import { Button } from "../ui/Button";
import { Tv } from "../ui/icons";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { ContinueCard, GridTile, GroupRow, WatchListRow } from "./WatchRows";

/** How many library entries are shown at first and added each time the end of the list is reached. */
export const PAGE_SIZE = 24;
const GRID_COLUMNS = 3;
/** Entries of "Demnächst" shown before "Alle". */
const UPCOMING_PREVIEW = 3;

export type ViewMode = "LIST" | "GRID";

type Entry =
  | { key: string; kind: "title"; count: number; title: string; toggle?: boolean }
  | { key: string; kind: "continue" }
  | { items: WatchItem[]; key: string; kind: "grid" }
  | { first: boolean; item: WatchItem; key: string; kind: "row"; last: boolean };

type WatchlistListProps = {
  footer: ReactElement;
  header: ReactElement;
  /** Episodes whose "gesehen" is on its way. */
  markingIds: ReadonlySet<string>;
  onLoadMore: () => void;
  onMarkWatched: (episode: WatchEpisode) => void;
  onOpenCreate: () => void;
  /** Pull to refresh. */
  onRefresh: () => Promise<unknown>;
  onSelect: (item: WatchItem) => void;
  onToggleUpcoming: () => void;
  searching: boolean;
  showAllUpcoming: boolean;
  view: WatchlistView;
  viewMode: ViewMode;
  visibleCount: number;
};

function buildEntries({ showAllUpcoming, view, viewMode, visibleCount }: Pick<WatchlistListProps, "showAllUpcoming" | "view" | "viewMode" | "visibleCount">) {
  const entries: Entry[] = [];
  const rows = (items: WatchItem[], prefix: string) =>
    items.forEach((item, index) => entries.push({ first: index === 0, item, key: `${prefix}-${item.id}`, kind: "row", last: index === items.length - 1 }));

  if (view.continueItems.length) {
    entries.push({ count: view.continueItems.length, key: "continue-title", kind: "title", title: "Weiter schauen" });
    entries.push({ key: "continue", kind: "continue" });
  }

  if (view.upcomingItems.length) {
    const shown = showAllUpcoming ? view.upcomingItems : view.upcomingItems.slice(0, UPCOMING_PREVIEW);
    entries.push({ count: view.upcomingItems.length, key: "upcoming-title", kind: "title", title: "Demnächst", toggle: view.upcomingItems.length > UPCOMING_PREVIEW });
    rows(shown, "upcoming");
  }

  // Only the first `visibleCount` library entries (over all sections) are built, more are added at the end of the list.
  let remaining = visibleCount;
  for (const section of view.sections) {
    const shown = section.items.slice(0, remaining);
    if (!shown.length) continue;
    remaining -= shown.length;

    entries.push({ count: section.items.length, key: `title-${section.mediaType}`, kind: "title", title: mediaLabels[section.mediaType] });

    if (viewMode === "GRID") {
      for (let start = 0; start < shown.length; start += GRID_COLUMNS) {
        const items = shown.slice(start, start + GRID_COLUMNS);
        entries.push({ items, key: `grid-${items[0].id}`, kind: "grid" });
      }
    } else {
      rows(shown, "item");
    }
  }

  return entries;
}

/**
 * "Weiter schauen", "Demnächst" and the library sections on one page. Flattened into one array so the FlatList
 * only mounts the rows (and their cover images) that are on screen.
 */
export function WatchlistList(props: WatchlistListProps) {
  const { footer, header, markingIds, onLoadMore, onMarkWatched, onOpenCreate, onRefresh, onSelect, onToggleUpcoming, searching, showAllUpcoming, view, viewMode, visibleCount } = props;
  const entries = useMemo(() => buildEntries({ showAllUpcoming, view, viewMode, visibleCount }), [showAllUpcoming, view, viewMode, visibleCount]);

  const renderEntry = ({ index, item: entry }: { index: number; item: Entry }) => {
    if (entry.kind === "title") {
      return (
        <View className={`flex-row items-center justify-between pb-2 ${index === 0 ? "" : "pt-5"}`}>
          <Text variant="h6">
            {entry.title} <Text tone="muted" variant="h6">{entry.count}</Text>
          </Text>
          {entry.toggle ? (
            <Button onPress={onToggleUpcoming} size="sm" variant="ghost">
              {showAllUpcoming ? "Weniger" : `Alle ${entry.count}`}
            </Button>
          ) : null}
        </View>
      );
    }

    if (entry.kind === "continue") {
      return (
        <ScrollView className="-mx-4" contentContainerClassName="gap-3 px-4" horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
          {view.continueItems.map((item) => (
            <ContinueCard item={item} key={item.id} markingIds={markingIds} onMarkWatched={onMarkWatched} onPress={onSelect} />
          ))}
        </ScrollView>
      );
    }

    if (entry.kind === "grid") {
      return (
        <View className="mb-3.5 flex-row gap-3">
          {Array.from({ length: GRID_COLUMNS }, (_, column) => {
            const item = entry.items[column];
            return item ? <GridTile item={item} key={item.id} onPress={onSelect} /> : <View className="flex-1" key={`empty-${column}`} />;
          })}
        </View>
      );
    }

    return (
      <GroupRow first={entry.first} last={entry.last}>
        <WatchListRow item={entry.item} onPress={onSelect} />
      </GroupRow>
    );
  };

  const refreshControl = usePullRefreshControl(onRefresh);

  return (
    <FlatList
      contentContainerClassName="p-4 pb-20"
      data={entries}
      initialNumToRender={12}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(entry) => entry.key}
      ListEmptyComponent={
        <StateView
          actionLabel={searching ? undefined : "Eintrag anlegen"}
          icon={Tv}
          message={searching ? "Kein Titel passt zu deiner Suche." : "Lege deinen ersten Film, deine erste Serie oder deinen ersten Anime an."}
          onAction={searching ? undefined : onOpenCreate}
          title={searching ? "Nichts gefunden" : "Noch keine Einträge"}
        />
      }
      ListFooterComponent={footer}
      ListHeaderComponent={header}
      maxToRenderPerBatch={8}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.6}
      refreshControl={refreshControl}
      removeClippedSubviews
      renderItem={renderEntry}
      showsVerticalScrollIndicator={false}
      windowSize={7}
    />
  );
}
