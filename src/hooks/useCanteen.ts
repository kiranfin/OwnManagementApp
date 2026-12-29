import { keepPreviousData, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { canteenApi } from "../api/canteen.api";
import { useAuthStore } from "../store/auth.store";
import { useCanteenSettingsStore } from "../store/canteen.store";

// The backend caches each Mensa day for 30 minutes, the app keeps it for 15.
const STALE_MS = 15 * 60 * 1000;

export function useCanteenLocations() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => canteenApi.locations(token ?? ""),
    queryKey: ["canteen", "locations"],
    staleTime: Number.POSITIVE_INFINITY
  });
}

export function useCanteenMenu(date: string) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const locationId = useCanteenSettingsStore((state) => state.locationId);

  return useQuery({
    enabled: Boolean(token && userId),
    // A new day keeps the last one on screen (faded by DaySwipe) until it arrived, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
    queryFn: () => canteenApi.menu(token ?? "", locationId, date),
    queryKey: ["canteen", "menu", locationId, date],
    staleTime: STALE_MS
  });
}

/** The menus of several days, one request per day with the same cache as `useCanteenMenu`. For the week in the Windows app. */
export function useCanteenWeek(dates: string[]) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const locationId = useCanteenSettingsStore((state) => state.locationId);

  return useQueries({
    queries: dates.map((date) => ({
      enabled: Boolean(token && userId),
      queryFn: () => canteenApi.menu(token ?? "", locationId, date),
      queryKey: ["canteen", "menu", locationId, date],
      staleTime: STALE_MS
    }))
  });
}

/** Loads a day's menu into the cache before the user gets there, e.g. while a swipe to the neighbour day is still going on. */
export function usePrefetchCanteenMenu() {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const locationId = useCanteenSettingsStore((state) => state.locationId);

  return (date: string) => {
    if (!token || !userId) return;
    // Best effort: a failed prefetch only means the menu loads when the day is opened.
    void queryClient.prefetchQuery({ queryFn: () => canteenApi.menu(token, locationId, date), queryKey: ["canteen", "menu", locationId, date], staleTime: STALE_MS });
  };
}

/** Next day with a menu from `date` on. Pass null to skip the request. */
export function useCanteenUpcoming(date: string | null) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const locationId = useCanteenSettingsStore((state) => state.locationId);

  return useQuery({
    enabled: Boolean(token && userId && date),
    queryFn: () => canteenApi.upcoming(token ?? "", locationId, date ?? ""),
    queryKey: ["canteen", "upcoming", locationId, date],
    staleTime: STALE_MS
  });
}
