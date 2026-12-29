import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "../../components/ui/icons";
import { useHousehold } from "../../hooks/useHousehold";
import { useShoppingActions, useShoppingLists } from "../../hooks/useShopping";
import { showToast } from "../../store/toast.store";
import { ShoppingItem, ShoppingList } from "../../types";
import { marketColor, parseEntry } from "../../utils/shopping";

function summary(lists: ShoppingList[]) {
  if (!lists.length) return "Noch keine Märkte";
  const open = lists.reduce((sum, list) => sum + list.items.filter((item) => !item.checked).length, 0);
  return `${open} offen in ${lists.length} ${lists.length === 1 ? "Markt" : "Märkten"}`;
}

/** `create` starts a new entry right away, in the market `market` or else the first one (the widget's add button). */
export type ShoppingRouteParams = { create?: boolean; market?: string };

/** Everything Einkauf knows apart from its layout: the markets, what is being typed or edited and the sheets. */
export function useShoppingScreen(params: ShoppingRouteParams | undefined) {
  const query = useShoppingLists({ poll: true });
  const inHousehold = Boolean(useHousehold().household);
  const actions = useShoppingActions();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  const [clearTarget, setClearTarget] = useState<ShoppingList | null>(null);
  const [marketsOpen, setMarketsOpen] = useState(false);
  /** Market the sheet opens in edit mode, null when it opens from the header. */
  const [marketsEditId, setMarketsEditId] = useState<string | null>(null);
  const [addingMarket, setAddingMarket] = useState(false);
  const handledParams = useRef<typeof params>(undefined);

  // The link may arrive before the lists are loaded, so the entry starts once they are there, once per link.
  useEffect(() => {
    if (!params?.create || !query.data?.length || handledParams.current === params) return;
    handledParams.current = params;
    const target = query.data.find((list) => list.id === params.market) ?? query.data[0];
    setAddingIn(target.id);
  }, [params, query.data]);

  const lists = query.data ?? [];
  const allItems = lists.flatMap((list) => list.items);
  const detailItem = allItems.find((item) => item.id === detail.id) ?? null;

  const showUndo = (text: string, listId: string, items: ShoppingItem[]) => {
    if (items.length) showToast({ actionIcon: RotateCcw, actionLabel: "Rückgängig", onAction: () => actions.restoreItems(listId, items), text, tone: "deleted" });
  };

  const deleteItem = (item: ShoppingItem) => {
    actions.removeItem(item);
    showUndo(`${item.name} gelöscht`, item.shoppingListId, [item]);
  };

  const addItem = (list: ShoppingList, text: string) => {
    const parsed = parseEntry(text);
    if (!parsed.name) return;
    actions.addItem(list.id, { name: parsed.name, quantity: parsed.quantity ?? undefined });
  };

  const commitEdit = (item: ShoppingItem, text: string) => {
    if (!text.trim()) {
      deleteItem(item);
      return;
    }
    const parsed = parseEntry(text);
    const patch: { name?: string; quantity?: string } = {};
    if (parsed.name !== item.name) patch.name = parsed.name;
    if (parsed.quantity && parsed.quantity !== item.quantity) patch.quantity = parsed.quantity;
    if (Object.keys(patch).length) actions.updateItem(item, patch);
  };

  const clear = async (list: ShoppingList, onlyChecked: boolean) => {
    setClearTarget(null);
    const removed = await actions.clearList(list, onlyChecked);
    const text = onlyChecked ? `${removed.length} erledigte bei ${list.name} gelöscht` : `${list.name} geleert`;
    showUndo(text, list.id, removed);
  };

  // New markets are shared by default while in a household. The sheet can switch that per market.
  const createMarket = async (name: string, color: string, openAdd: boolean, shared: boolean = inHousehold) => {
    const created = await actions.createList(name, color, inHousehold ? shared : undefined);
    if (created && openAdd) setAddingIn(created.id);
  };

  const closeDetail = () => setDetail((current) => ({ ...current, open: false }));

  /** Everything a market section needs, the same on the phone and in the window. */
  const sectionProps = (list: ShoppingList, index: number) => ({
    adding: addingIn === list.id,
    collapsed: Boolean(collapsed[list.id]),
    color: marketColor(list, index),
    editingId,
    list,
    onAdd: addItem,
    onClear: setClearTarget,
    onCommit: commitEdit,
    onDetails: (item: ShoppingItem) => setDetail({ id: item.id, open: true }),
    onEdit: (target: ShoppingList) => {
      setMarketsEditId(target.id);
      setMarketsOpen(true);
    },
    onEndAdd: () => setAddingIn((current) => (current === list.id ? null : current)),
    onEndEdit: (item: ShoppingItem) => setEditingId((current) => (current === item.id ? null : current)),
    onMark: (item: ShoppingItem) => actions.updateItem(item, { marked: !item.marked }),
    onStartAdd: (target: ShoppingList) => {
      setEditingId(null);
      setAddingIn(target.id);
    },
    onStartEdit: (item: ShoppingItem) => {
      setAddingIn(null);
      setEditingId(item.id);
    },
    onToggle: (item: ShoppingItem) => actions.updateItem(item, { checked: !item.checked }),
    onToggleCollapse: (target: ShoppingList) => setCollapsed((current) => ({ ...current, [target.id]: !current[target.id] }))
  });

  const openMarkets = () => {
    setMarketsEditId(null);
    setMarketsOpen(true);
  };

  const startMarket = () => {
    setEditingId(null);
    setAddingIn(null);
    setAddingMarket(true);
  };

  /** Removes the ticked entries of every market at once, with one "Rückgängig" for all of them. */
  const clearChecked = async () => {
    const targets = lists.filter((list) => list.items.some((item) => item.checked));
    const removed = await Promise.all(targets.map(async (list) => ({ items: await actions.clearList(list, true), listId: list.id })));
    const count = removed.reduce((sum, entry) => sum + entry.items.length, 0);
    if (!count) return;
    showToast({
      actionIcon: RotateCcw,
      actionLabel: "Rückgängig",
      onAction: () => removed.forEach((entry) => entry.items.length && actions.restoreItems(entry.listId, entry.items)),
      text: `${count} erledigte gelöscht`,
      tone: "deleted"
    });
  };

  return {
    actions,
    addingMarket,
    allChecked: allItems.filter((item) => item.checked).length,
    clear,
    clearChecked,
    clearTarget,
    closeDetail,
    createMarket,
    deleteItem,
    detail,
    detailItem,
    inHousehold,
    lists,
    marketsEditId,
    marketsOpen,
    openMarkets,
    query,
    sectionProps,
    setAddingMarket,
    setClearTarget,
    setMarketsOpen,
    startMarket,
    summary: summary(lists)
  };
}

export type ShoppingScreenState = ReturnType<typeof useShoppingScreen>;
