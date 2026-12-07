import { onlineManager } from "@tanstack/react-query";
import { shoppingApi } from "../api/shopping.api";
import { todosApi } from "../api/todos.api";
import { mustQueueShoppingOp, queueShoppingOp } from "../offline/queueShopping";
import { queryClient } from "../offline/queryClient";
import { ShoppingOp } from "../offline/shoppingOutbox";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { ShoppingList, Todo } from "../types";
import { isNetworkError } from "../utils/errors";
import { readCached, writeCached } from "./cache";
import { currentToken } from "./session";

/** Draws the widget again from the cache, called between the optimistic change and the request. */
type Redraw = () => Promise<void>;

/**
 * Ticks a todo: shown as done at once, then sent. A widget has no way to show an alert, so a failed request
 * puts the todo back and is logged.
 */
export async function tickTodo(userId: string, todoId: string, redraw: Redraw) {
  const key = ["todos", userId];
  const previous = readCached<Todo[]>(key).data;
  const completedAt = new Date().toISOString();
  await writeCached<Todo[]>(key, (list) => list?.map((todo) => (todo.id === todoId ? { ...todo, completedAt, status: "DONE" } : todo)));
  await redraw();

  try {
    await todosApi.complete(currentToken(), todoId);
    await queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  } catch (error) {
    console.warn("Widget: Todo konnte nicht abgehakt werden", error);
    await writeCached<Todo[]>(key, () => previous);
  }
}

function toggleItem(lists: ShoppingList[] | undefined, itemId: string, checked: boolean) {
  return lists?.map((list) => ({ ...list, items: list.items.map((item) => (item.id === itemId ? { ...item, checked } : item)) }));
}

/**
 * Ticks (or un-ticks) a shopping item the way the app does: shown at once, sent right away when online, kept in the
 * outbox otherwise, so it also works offline and arrives later.
 */
export async function tickShoppingItem(userId: string, itemId: string, redraw: Redraw) {
  const key = ["shopping-lists", userId];
  const previous = readCached<ShoppingList[]>(key).data;
  const current = previous?.flatMap((list) => list.items).find((item) => item.id === itemId);
  if (!current) return;

  const checked = !current.checked;
  const op: ShoppingOp = { itemId, patch: { checked }, type: "update" };
  await useShoppingOutboxStore.persist.rehydrate();
  await writeCached<ShoppingList[]>(key, (lists) => toggleItem(lists, itemId, checked));
  await redraw();

  if (mustQueueShoppingOp()) {
    queueShoppingOp(userId, op, !onlineManager.isOnline());
    return;
  }
  try {
    await shoppingApi.updateItem(currentToken(), itemId, { checked });
  } catch (error) {
    if (isNetworkError(error)) {
      queueShoppingOp(userId, op, true);
      return;
    }
    console.warn("Widget: Eintrag konnte nicht abgehakt werden", error);
    await writeCached<ShoppingList[]>(key, () => previous);
  }
}
