import { useQuery } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";

function useNutritionQuery<T>(name: string, load: (token: string) => Promise<T>) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({ enabled: Boolean(token && userId), queryFn: () => load(token ?? ""), queryKey: ["nutrition", userId, name] });
}

/** Foods of the last 30 days with the amount used last time. */
export const useRecentFoods = () => useNutritionQuery("recent", nutritionApi.recent);
export const useFavoriteFoods = () => useNutritionQuery("favorites", nutritionApi.favorites);
export const useCustomFoods = () => useNutritionQuery("custom", nutritionApi.customFoods);
export const useCombos = () => useNutritionQuery("combos", nutritionApi.combos);
