import { useQuery } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";

/** Per day numbers, averages and the streak for a range of days (the strip, the history). */
export function useNutritionStats(from: string, to: string) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => nutritionApi.stats(token ?? "", from, to),
    queryKey: ["nutrition", userId, "stats", from, to]
  });
}
