import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { Alert } from "react-native";
import { ShoppingItemInput, ShoppingItemPatch, ShoppingListPatch, shoppingApi } from "../api/shopping.api";
import { mustQueueShoppingOp, queueShoppingOp } from "../offline/queueShopping";
import { createTempId, ShoppingOp } from "../offline/shoppingOutbox";
import { useAuthStore } from "../store/auth.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { ShoppingItem, ShoppingList } from "../types";
import { isNetworkError, userErrorMessage } from "../utils/errors";

export function useShoppingLists() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => shoppingApi.lists(token ?? ""),
    queryKey: ["shopping-lists", userId]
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

/**
 * Every change is written into the cache right away, so ticking off and typing feel instant.
 * The list is fetched again once no change is running anymore, a failed change rolls back.
 * Item changes that cannot reach the backend (offline) stay in the cache and wait in the outbox instead.
 */
export function useShoppingActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const pending = useRef(0);
  const key = ["shopping-lists", userId];

  const read = () => queryClient.getQueryData<ShoppingList[]>(key) ?? [];
  const write = (lists: ShoppingList[]) => queryClient.setQueryData<ShoppingList[]>(key, lists);

  /**
   * Resolves to the response, `null` when the change failed and was rolled back, and `undefined` when it was
   * kept in the outbox. `op` is the queued form of the change, left out for changes that need a connection.
   */
  async function run<T>(errorTitle: string, change: (lists: ShoppingList[]) => ShoppingList[], request: () => Promise<T>, op?: ShoppingOp) {
    pending.current += 1;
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
      Alert.alert(errorTitle, userErrorMessage(error));
      return null;
    } finally {
      pending.current -= 1;
      // A refetch would overwrite changes that are still waiting in the outbox.
      if (pending.current === 0 && useShoppingOutboxStore.getState().ops.length === 0) queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
    }
  }

  const addItem = async (listId: string, input: ShoppingItemInput) => {
    const tempId = createTempId();
    const temp: ShoppingItem = {
      checked: false,
      createdAt: new Date().toISOString(),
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

  const updateItem = (item: ShoppingItem, patch: ShoppingItemPatch) =>
    run(
      "Eintrag konnte nicht gespeichert werden",
      (lists) => {
        const updated: ShoppingItem = { ...item, ...patch } as ShoppingItem;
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

  const removeItem = (item: ShoppingItem) =>
    run(
      "Eintrag konnte nicht gelöscht werden",
      (lists) => mapItems(lists, (items) => items.filter((entry) => entry.id !== item.id)),
      () => shoppingApi.removeItem(token, item.id),
      { itemId: item.id, type: "remove" }
    );

  /** Deletes all items of a market or only the checked ones. Returns what was removed, for "Rückgängig". */
  const clearList = async (list: ShoppingList, onlyChecked: boolean) => {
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

  const createList = async (name: string, color: string) => {
    const created = await run("Markt konnte nicht angelegt werden", (lists) => lists, () => shoppingApi.createList(token, { color, name }));
    if (created && !read().some((list) => list.id === created.id)) write([...read(), created]);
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
