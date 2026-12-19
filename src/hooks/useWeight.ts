import { useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { userErrorMessage } from "../utils/errors";

/** All weight entries, oldest first. */
export function useWeight() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({ enabled: Boolean(token && userId), queryFn: () => nutritionApi.weight(token ?? ""), queryKey: ["nutrition", userId, "weight"] });
}

/** Saves or deletes the weight of a day. One weight per day, a second value replaces the first. */
export function useWeightActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  async function run(errorTitle: string, request: () => Promise<unknown>) {
    try {
      await request();
      // The goal depends on the weight, so the profile and the days are loaded again too.
      await queryClient.invalidateQueries({ queryKey: ["nutrition", userId] });
      return true;
    } catch (error) {
      showAlert(errorTitle, userErrorMessage(error));
      return false;
    }
  }

  return {
    remove: (day: string) => run("Gewicht konnte nicht gelöscht werden", () => nutritionApi.removeWeight(token, day)),
    save: (day: string, kg: number) => run("Gewicht konnte nicht gespeichert werden", () => nutritionApi.putWeight(token, day, kg))
  };
}
