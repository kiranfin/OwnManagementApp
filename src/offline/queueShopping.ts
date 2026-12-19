import { onlineManager } from "@tanstack/react-query";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { ShoppingOp } from "./shoppingOutbox";
import { WifiOff } from "../components/ui/icons";
import { showToast } from "../store/toast.store";

export const OFFLINE_SAVED_MESSAGE = "Offline gespeichert";

/**
 * True when a change must wait instead of being sent: no connection, or older changes are still
 * queued (sending a new one first would reorder them).
 */
export function mustQueueShoppingOp() {
  return !onlineManager.isOnline() || useShoppingOutboxStore.getState().ops.length > 0;
}

/** Keeps a change for later. `announce` shows "Offline gespeichert", it is left out when the queue is about to be sent anyway. */
export function queueShoppingOp(userId: string, op: ShoppingOp, announce: boolean) {
  const store = useShoppingOutboxStore.getState();
  store.enqueue(userId, op);
  if (announce) showToast({ icon: WifiOff, text: OFFLINE_SAVED_MESSAGE });
}
