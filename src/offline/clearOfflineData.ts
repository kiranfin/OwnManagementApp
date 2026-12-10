import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { queryClient } from "./queryClient";
import { queryPersister } from "./queryPersister";

/** Forgets everything kept for offline use: the cache in memory, the copy on disk and waiting Einkauf and Health changes. Used when an account leaves the device. */
export async function clearOfflineData() {
  queryClient.clear();
  useShoppingOutboxStore.getState().clear();
  useNutritionOutboxStore.getState().clear();
  await queryPersister.removeClient();
}
