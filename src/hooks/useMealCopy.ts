import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { Meal, NutritionDay } from "../types";
import { userErrorMessage } from "../utils/errors";
import { mealEntries } from "../utils/nutrition";
import { shiftDay } from "../utils/nutritionDay";
import { useNutritionActions } from "./useNutritionActions";

const DAY_STALE_MS = 60_000;

/** "Von gestern": copies the entries of a meal of the day before into the same meal of `day`. Resolves to the number of copies. */
export function useCopyFromYesterday() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const { copyEntries } = useNutritionActions();

  return async (day: string, meal: Meal) => {
    const yesterday = shiftDay(day, -1);
    try {
      const source = await queryClient.fetchQuery<NutritionDay>({
        queryFn: () => nutritionApi.day(token, yesterday),
        queryKey: ["nutrition", userId, "day", yesterday],
        staleTime: DAY_STALE_MS
      });
      const entries = mealEntries(source, meal);
      if (entries.length === 0) {
        showAlert("Nichts zu kopieren", "Gestern gab es hier keine Einträge.", undefined, { tone: "info" });
        return 0;
      }
      const copied = await copyEntries(entries, day, meal);
      // `null`: the copy failed, it was rolled back and the alert is shown.
      return copied === null ? 0 : entries.length;
    } catch (error) {
      showAlert("Einträge konnten nicht kopiert werden", userErrorMessage(error));
      return 0;
    }
  };
}
