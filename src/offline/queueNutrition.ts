import { onlineManager } from "@tanstack/react-query";
import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { NutritionOp } from "./nutritionOutbox";

/** True when a change must wait: no connection, or older changes are still queued (sending first would reorder them). */
export function mustQueueNutritionOp() {
  return !onlineManager.isOnline() || useNutritionOutboxStore.getState().ops.length > 0;
}

/** Keeps a change for later. */
export function queueNutritionOp(userId: string, op: NutritionOp) {
  useNutritionOutboxStore.getState().enqueue(userId, op);
}
