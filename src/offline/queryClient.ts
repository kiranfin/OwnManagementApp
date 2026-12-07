import { QueryClient } from "@tanstack/react-query";
import { CACHE_MAX_AGE_MS } from "./queryPersister";

export const queryClient = new QueryClient({
  defaultOptions: {
    // Offline, mutations would wait silently for a connection. Todos and Haushalt are read only then,
    // so they must fail at once, roll back and show "Keine Verbindung".
    mutations: { networkMode: "always" },
    queries: {
      // Must be at least the persister's maxAge, otherwise restored data is dropped as unused.
      gcTime: CACHE_MAX_AGE_MS,
      retry: 1,
      staleTime: 15_000
    }
  }
});
