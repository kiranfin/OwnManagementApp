import { InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { FoodSearchResult } from "../types";
import { useDebouncedValue } from "./useDebouncedValue";

const SEARCH_DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 2;
const SEARCH_STALE_MS = 60 * 60 * 1000;

/** Food search with a debounce. Own and basic foods come first, then Open Food Facts, 20 more per page. */
export function useFoodSearch(text: string) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const query = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS);
  const active = query.length >= MIN_QUERY_LENGTH;

  const result = useInfiniteQuery<FoodSearchResult, Error, InfiniteData<FoodSearchResult>, (string | undefined)[], number>({
    enabled: Boolean(token && userId) && active,
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => nutritionApi.search(token ?? "", query, pageParam),
    queryKey: ["nutrition", userId, "search", query],
    staleTime: SEARCH_STALE_MS
  });

  return {
    ...result,
    active,
    // The text changed but the debounce did not fire yet.
    pending: text.trim() !== query && text.trim().length >= MIN_QUERY_LENGTH,
    items: active ? (result.data?.pages.flatMap((page) => page.items) ?? []) : [],
    offError: result.data?.pages.find((page) => page.offError)?.offError ?? null
  };
}
