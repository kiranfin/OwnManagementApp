import { haptic } from "../utils/haptics";
import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { ShoppingItemInput, ShoppingItemPatch, ShoppingListPatch, shoppingApi } from "../api/shopping.api";
import { useSharedPollInterval } from "./useHousehold";
import { mustQueueShoppingOp, queueShoppingOp } from "../offline/queueShopping";
import { ShoppingOp } from "../offline/shoppingOutbox";
import { createTempId } from "../offline/tempId";
import { useAuthStore } from "../store/auth.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { PersonRef, ShoppingItem, ShoppingList } from "../types";
import { isNetworkError, userErrorMessage } from "../utils/errors";
import { replaceById } from "../utils/listCache";

/** Changes that are on their way to the backend right now, over all screens. */
const runningChanges = { current: 0 };

/**
 * The market lists. With `poll` they are fetched again every few seconds while the screen is open in a household,
 * so the other person's changes show up. Polling waits while own changes are running or queued: the answer would
 * not contain them yet and would overwrite the optimistic state.
 */
export function useShoppingLists({ poll = false }: { poll?: boolean } = {}) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const pollInterval = useSharedPollInterval();

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => shoppingApi.lists(token ?? ""),
    queryKey: ["shopping-lists", userId],
    refetchInterval: () => (poll && pollInterval && runningChanges.current === 0 && useShoppingOutboxStore.getState().ops.length === 0 ? pollInterval : false)
  });
}

function toInput(item: ShoppingItem): ShoppingItemInput {
  return {
    checked: item.checked,
    marked: item.marked,
    name: item.name,
    note: item.note ?? undefined,
    quantity: item.quantity ?? undefined
  };
}

function mapItems(lists: ShoppingList[], fn: (items: ShoppingItem[], list: ShoppingList) => ShoppingItem[]) {
  return lists.map((list) => ({ ...list, items: fn(list.items, list) }));
}

/** Who ticked an item off and when, for the optimistic copy. The backend sets the same fields. */
function checkedFields(item: ShoppingItem, checked: boolean | undefined, me: PersonRef | null) {
  if (checked === undefined || checked === item.checked) return {};
  return checked ? { checkedAt: new Date().toISOString(), checkedBy: me } : { checkedAt: null, checkedBy: null };
}

/**
 * Every change is written into the cache right away, so ticking off and typing feel instant.
 * The list is fetched again once no change is running anymore, a failed change rolls back.
 * Item changes that cannot reach the backend (offline) stay in the cache and wait in the outbox instead.
 */
export function useShoppingActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const me: PersonRef | null = user ? { displayName: user.displayName?.trim() || user.email.split("@")[0], id: user.id } : null;
  const queryClient = useQueryClient();
  const key = ["shopping-lists", userId];

  const read = () => queryClient.getQueryData<ShoppingList[]>(key) ?? [];
  const write = (lists: ShoppingList[]) => queryClient.setQueryData<ShoppingList[]>(key, lists);

  /**
   * Resolves to the response, `null` when the change failed and was rolled back, and `undefined` when it was
   * kept in the outbox. `op` is the queued form of the change, left out for changes that need a connection.
   */
  async function run<T>(errorTitle: string, change: (lists: ShoppingList[]) => ShoppingList[], request: () => Promise<T>, op?: ShoppingOp) {
    runningChanges.current += 1;
    await queryClient.cancelQueries({ queryKey: ["shopping-lists"] });
    const previous = read();
    write(change(previous));

    try {
      if (op && userId && mustQueueShoppingOp()) {
        queueShoppingOp(userId, op, !onlineManager.isOnline());
        return undefined;
      }
      return await request();
    } catch (error) {
      if (op && userId && isNetworkError(error)) {
        queueShoppingOp(userId, op, true);
        return undefined;
      }
      write(previous);
      haptic.error();
      showAlert(errorTitle, userErrorMessage(error));
      return null;
    } finally {
      runningChanges.current -= 1;
      // A refetch would overwrite changes that are still waiting in the outbox.
      if (runningChanges.current === 0 && useShoppingOutboxStore.getState().ops.length === 0) queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
    }
  }

  const addItem = async (listId: string, input: ShoppingItemInput) => {
    const tempId = createTempId();
    const temp: ShoppingItem = {
      checked: false,
      checkedAt: null,
      checkedBy: null,
      createdAt: new Date().toISOString(),
      createdBy: me,
      id: tempId,
      marked: false,
      name: input.name,
      note: input.note ?? null,
      quantity: input.quantity ?? null,
      shoppingListId: listId
    };
    const created = await run(
      "Eintrag konnte nicht gespeichert werden",
      (lists) => mapItems(lists, (items, list) => (list.id === listId ? [...items, temp] : items)),
      () => shoppingApi.createItem(token, listId, input),
      { input, listId, tempId, type: "create" }
    );
    // Swap the temporary id for the real one, so edits right after adding already reach the backend.
    if (created) write(mapItems(read(), (items) => items.map((item) => (item.id === tempId ? created : item))));
  };

  const updateItem = (item: ShoppingItem, patch: ShoppingItemPatch) => {
    if (patch.checked && !item.checked) haptic.light();
    return run(
      "Eintrag konnte nicht gespeichert werden",
      (lists) => {
        const updated: ShoppingItem = { ...item, ...patch, ...checkedFields(item, patch.checked, me) } as ShoppingItem;
        const target = patch.shoppingListId ?? item.shoppingListId;
        return mapItems(lists, (items, list) => {
          const without = items.filter((entry) => entry.id !== item.id);
          if (list.id !== target) return without;
          if (target === item.shoppingListId) return items.map((entry) => (entry.id === item.id ? updated : entry));
          return [...without, updated];
        });
      },
      () => shoppingApi.updateItem(token, item.id, patch),
      { itemId: item.id, patch, type: "update" }
    );
  };

  const removeItem = (item: ShoppingItem) => {
    haptic.medium();
    return run(
      "Eintrag konnte nicht gelöscht werden",
      (lists) => mapItems(lists, (items) => items.filter((entry) => entry.id !== item.id)),
      () => shoppingApi.removeItem(token, item.id),
      { itemId: item.id, type: "remove" }
    );
  };

  /** Deletes all items of a market or only the checked ones. Returns what was removed, for "Rückgängig". */
  const clearList = async (list: ShoppingList, onlyChecked: boolean) => {
    haptic.medium();
    const removed = list.items.filter((item) => !onlyChecked || item.checked);
    const result = await run(
      "Markt konnte nicht geleert werden",
      (lists) => mapItems(lists, (items, entry) => (entry.id === list.id ? items.filter((item) => onlyChecked && !item.checked) : items)),
      () => shoppingApi.clearList(token, list.id, onlyChecked),
      { listId: list.id, onlyChecked, type: "clear" }
    );
    return result === null ? [] : removed;
  };

  const restoreItems = (listId: string, items: ShoppingItem[]) =>
    run(
      "Einträge konnten nicht wiederhergestellt werden",
      (lists) => mapItems(lists, (current, list) => (list.id === listId ? [...current, ...items] : current)),
      () => shoppingApi.restoreItems(token, listId, items.map(toInput)),
      { items: items.map(toInput), listId, type: "restore" }
    );

  // The market shows at once with a temporary id, like an item. The answer swaps it for the real one.
  const createList = async (name: string, color: string, shared?: boolean) => {
    const tempId = createTempId();
    const temp: ShoppingList = {
      color,
      householdId: null,
      id: tempId,
      items: [],
      name,
      position: read().reduce((highest, list) => Math.max(highest, list.position), -1) + 1,
      shared: Boolean(shared)
    };
    const created = await run("Markt konnte nicht angelegt werden", (lists) => [...lists, temp], () => shoppingApi.createList(token, { color, name, shared }));
    if (created) write(replaceById(read(), tempId, created));
    return created;
  };

  const updateList = (id: string, patch: ShoppingListPatch) =>
    run(
      "Markt konnte nicht gespeichert werden",
      (lists) => lists.map((list) => (list.id === id ? { ...list, ...patch } : list)),
      () => shoppingApi.updateList(token, id, patch)
    );

  const removeList = (id: string) =>
    run(
      "Markt konnte nicht gelöscht werden",
      (lists) => lists.filter((list) => list.id !== id),
      () => shoppingApi.removeList(token, id)
    );

  const reorderLists = (ids: string[]) =>
    run(
      "Reihenfolge konnte nicht gespeichert werden",
      (lists) => ids.map((id) => lists.find((list) => list.id === id)).filter((list): list is ShoppingList => Boolean(list)),
      () => shoppingApi.reorderLists(token, ids)
    );

  return { addItem, clearList, createList, removeItem, removeList, reorderLists, restoreItems, updateItem, updateList };
}
