import { useEffect } from "react";
import { shoppingApi } from "../api/shopping.api";
import { useAuthStore } from "../store/auth.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { ShoppingList } from "../types";
import { isNetworkError, userErrorMessage } from "../utils/errors";
import { useIsOnline } from "./network";
import { queryClient } from "./queryClient";
import { ShoppingOp } from "./shoppingOutbox";
import { showToast } from "../store/toast.store";

let flushing = false;

/** Sends one operation. After a `create` the temporary item is replaced by the real one in the cache and in waiting operations. */
async function sendOp(token: string, userId: string, op: ShoppingOp) {
  if (op.type === "create") {
    const created = await shoppingApi.createItem(token, op.listId, op.input);
    useShoppingOutboxStore.getState().remap(op.tempId, created.id);
    queryClient.setQueryData<ShoppingList[]>(["shopping-lists", userId], (lists) =>
      lists?.map((list) => ({ ...list, items: list.items.map((item) => (item.id === op.tempId ? created : item)) }))
    );
    return;
  }
  if (op.type === "update") await shoppingApi.updateItem(token, op.itemId, op.patch);
  else if (op.type === "remove") await shoppingApi.removeItem(token, op.itemId);
  else if (op.type === "clear") await shoppingApi.clearList(token, op.listId, op.onlyChecked);
  else await shoppingApi.restoreItems(token, op.listId, op.items);
}

/** Sends operations until the queue is empty. Returns false when it stopped early (no connection, or another account is active). */
async function drainOutbox(token: string, userId: string) {
  const store = useShoppingOutboxStore.getState();

  for (let op = store.ops[0]; op; op = useShoppingOutboxStore.getState().ops[0]) {
    if (useShoppingOutboxStore.getState().userId !== userId) return false;
    store.setSending(true);
    try {
      await sendOp(token, userId, op);
    } catch (error) {
      if (isNetworkError(error)) return false;
      // The backend refused this change (e.g. the item was deleted elsewhere). It can never succeed, so it is dropped.
      console.warn("Einkauf: Änderung wurde verworfen", op, error);
      showToast({ text: `Eine Änderung konnte nicht gesendet werden: ${userErrorMessage(error)}`, tone: "error" });
    } finally {
      store.setSending(false);
    }
    store.finishFirst();
  }

  return true;
}

/** Sends the waiting changes one by one in order. Stops at the first one that finds no connection. */
async function flushOutbox(token: string, userId: string) {
  if (flushing) return;
  flushing = true;
  let drained = false;

  try {
    drained = await drainOutbox(token, userId);
  } finally {
    flushing = false;
  }

  if (!drained) return;
  // A change added while the last one was on its way is still waiting.
  if (useShoppingOutboxStore.getState().ops.length > 0) return flushOutbox(token, userId);

  // Everything is sent: load the real state, which also replaces what other devices changed meanwhile.
  await queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
}

/** Sends the Einkauf changes made offline once a connection is there, on app start and whenever a change is added while online. */
export function ShoppingOutboxSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const hydrated = useShoppingOutboxStore((state) => state.hasHydrated);
  const owner = useShoppingOutboxStore((state) => state.userId);
  const opCount = useShoppingOutboxStore((state) => state.ops.length);
  const online = useIsOnline();

  useEffect(() => {
    if (!hydrated || !online || !token || !userId || owner !== userId || opCount === 0) return;
    flushOutbox(token, userId).catch((error) => console.warn("Einkauf konnte nicht synchronisiert werden", error));
  }, [hydrated, online, opCount, owner, token, userId]);

  return null;
}
