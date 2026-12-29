import { useCallback, useEffect, useMemo, useState } from "react";
import { PAGE_SIZE, ViewMode } from "../../components/watchlist/WatchlistList";
import { emptyItemForm, WatchItemForm } from "../../components/watchlist/watchForm";
import { useLinkAction } from "../../hooks/useLinkAction";
import { useRememberedState } from "../../hooks/useRememberedState";
import { useWatchlistActions, useWatchlistData } from "../../hooks/useWatchlist";
import { WatchItem } from "../../types";
import { buildWatchlistView, MediaFilter } from "../../utils/watchlistView";

/** Everything the Watchlist knows apart from its layout: filters, the library, the forms of its sheets and what changes it. */
export function useWatchlistScreen(params: { create?: boolean } | undefined) {
  const { genres, items } = useWatchlistData();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [media, setMedia] = useRememberedState<MediaFilter>("watchlist.media", "ALL");
  const [genre, setGenre] = useState<string | null>(null);
  const [viewMode, setViewMode] = useRememberedState<ViewMode>("watchlist.view", "GRID");
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [createOpen, setCreateOpen] = useState(false);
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

  return {
    actions,
    allItems,
    createForm,
    createOpen,
    editForm,
    editingItem,
    filterOpen,
    genre,
    genresOpen,
    hasMore,
    importOpen,
    items,
    loadMore,
    media,
    query,
    searchOpen,
    selectItem,
    selectedItem,
    setCreateForm,
    setCreateOpen,
    setEditForm,
    setEditingItem,
    setFilterOpen,
    setGenre,
    setGenresOpen,
    setImportOpen,
    setMedia,
    setQuery,
    setSearchOpen,
    setSelectedId,
    setShowAllUpcoming,
    setViewMode,
    setVisibleCount,
    showAllUpcoming,
    view,
    viewMode,
    visibleCount,
    watchingCount
  };
}

export type WatchlistScreenState = ReturnType<typeof useWatchlistScreen>;
