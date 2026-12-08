import { useInfiniteQuery } from "@tanstack/react-query";
import { HouseholdCompletion } from "../types";
import { COMPLETIONS_PAGE_SIZE, householdApi } from "../api/household.api";
import { useAuthStore } from "../store/auth.store";

/** History of one routine, newest first, loaded page by page. Only runs while `enabled` (the sheet is open). */
export function useHouseholdCompletions(taskId: string | undefined, enabled: boolean) {
  const token = useAuthStore((state) => state.accessToken) ?? "";

  const query = useInfiniteQuery<HouseholdCompletion[], Error, { pages: HouseholdCompletion[][] }, (string | undefined)[], string | undefined>({
    enabled: Boolean(enabled && taskId && token),
    getNextPageParam: (last) => (last.length === COMPLETIONS_PAGE_SIZE ? last[last.length - 1].id : undefined),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => householdApi.completions(token, taskId ?? "", pageParam),
    queryKey: ["household-completions", taskId] as (string | undefined)[]
  });

  return { ...query, completions: query.data?.pages.flat() ?? [] };
}
