import { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * The newest data in the cache under a key prefix, e.g. the 24 hour forecast of Heute while the Wetter screen asks for 72
 * hours of the same place. Used as `placeholderData`, so a screen that shows the same thing as a Heute widget opens with that
 * data at once instead of a loader, and swaps in its own answer when it arrives.
 */
export function freshestCachedData<T>(queryClient: QueryClient, prefix: QueryKey): T | undefined {
  let freshest: { data: T; updatedAt: number } | undefined;
  for (const query of queryClient.getQueryCache().findAll({ queryKey: prefix })) {
    const { data, dataUpdatedAt } = query.state;
    if (data === undefined) continue;
    if (!freshest || dataUpdatedAt > freshest.updatedAt) freshest = { data: data as T, updatedAt: dataUpdatedAt };
  }
  return freshest?.data;
}
