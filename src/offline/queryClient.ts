import { QueryClient } from "@tanstack/react-query";
import { CACHE_MAX_AGE_MS } from "./queryPersister";
import { shouldRetryQuery } from "./retryPolicy";

/**
 * Data younger than this is shown without a new request when a screen opens or the app comes back to the front.
 * Own changes update the cache at once and the other person's changes come by push or polling, so a minute is enough.
 */
const DEFAULT_STALE_MS = 60_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    // Offline, mutations would wait silently for a connection. Todos and Haushalt are read only then,
    // so they must fail at once, roll back and show "Keine Verbindung".
    mutations: { networkMode: "always" },
    queries: {
      // Must be at least the persister's maxAge, otherwise restored data is dropped as unused.
      gcTime: CACHE_MAX_AGE_MS,
      retry: shouldRetryQuery,
      staleTime: DEFAULT_STALE_MS
    }
  }
});
