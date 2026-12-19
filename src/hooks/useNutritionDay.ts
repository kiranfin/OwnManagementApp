import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { useWeatherForecast } from "./useWeatherForecast";
import { effectiveWaterGoal } from "../utils/waterGoal";
import { todayDay } from "../utils/nutritionDay";

/** One day of the Health diary: goal, entries by meal, water and totals. Also feeds Heute and the homescreen widgets. */
export function useNutritionDay(day: string, enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: enabled && Boolean(token && userId),
    // A new day keeps the last one on screen (faded by DaySwipe) until it arrived, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
    queryFn: () => nutritionApi.day(token ?? "", day),
    queryKey: ["nutrition", userId, "day", day]
  });
}

/** Loads a day into the cache before the user gets there, e.g. while a swipe to the neighbour day is still going on. */
export function usePrefetchNutritionDay() {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return (day: string) => {
    if (!token || !userId) return;
    // Best effort: a failed prefetch only means the day loads when it is opened.
    void queryClient.prefetchQuery({ queryFn: () => nutritionApi.day(token, day), queryKey: ["nutrition", userId, "day", day] });
  };
}

/**
 * The water goal of a day. Today gets the hot day bonus from the weather cache of the Wetter module,
 * other days use the plain goal.
 */
export function useWaterGoal(day: string, goalMl: number | undefined, hotDayBonus: boolean | undefined) {
  const forecast = useWeatherForecast(48);
  const todayMax = forecast.data?.daily.find((entry) => entry.date.slice(0, 10) === todayDay())?.temperatureMaxC;
  if (goalMl === undefined) return undefined;
  return effectiveWaterGoal(goalMl, Boolean(hotDayBonus) && day === todayDay(), todayMax);
}
