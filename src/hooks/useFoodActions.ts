import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { ComboInput, FoodInput, nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { Food } from "../types";
import { userErrorMessage } from "../utils/errors";
import { foodKey } from "../utils/nutrition";

/**
 * Favorites, own foods and combos. They need a connection (no outbox): a failed change shows an alert and
 * the lists are loaded again afterwards.
 */
export function useFoodActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  /** Runs a change, then reloads the lists. Resolves to the result, or null after an alert. */
  async function run<T>(errorTitle: string, request: () => Promise<T>) {
    try {
      return await request();
    } catch (error) {
      showAlert(errorTitle, userErrorMessage(error));
      return null;
    } finally {
      void queryClient.invalidateQueries({ queryKey: ["nutrition", userId] });
    }
  }

  const setFavorite = (food: Pick<Food, "id" | "offCode">, favorite: boolean) =>
    run<unknown>("Favorit konnte nicht gespeichert werden", () => (favorite ? nutritionApi.addFavorite(token, foodKey(food)) : nutritionApi.removeFavorite(token, food.id ?? "")));

  return {
    createCombo: (input: ComboInput) => run("Kombi konnte nicht gespeichert werden", () => nutritionApi.createCombo(token, input)),
    createFood: (input: FoodInput) => run("Lebensmittel konnte nicht gespeichert werden", () => nutritionApi.createFood(token, input)),
    removeCombo: (id: string) => run("Kombi konnte nicht gelöscht werden", () => nutritionApi.removeCombo(token, id)),
    removeFood: (id: string) => run("Lebensmittel konnte nicht gelöscht werden", () => nutritionApi.removeFood(token, id)),
    setFavorite,
    updateCombo: (id: string, input: ComboInput) => run("Kombi konnte nicht gespeichert werden", () => nutritionApi.updateCombo(token, id, input)),
    updateFood: (id: string, input: FoodInput) => run("Lebensmittel konnte nicht gespeichert werden", () => nutritionApi.updateFood(token, id, input))
  };
}
