import { notifyManager, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { isStaleQuery, summarizeStaleQueries } from "../utils/staleQueries";

/**
 * Everything on screen that failed to refresh while its old data is still shown, as one state for `StaleNotice`:
 * the screen says "Stand von 14:02, nicht aktualisiert" once for all widgets instead of every widget saying nothing.
 */
export function useStaleQueries() {
  const queryClient = useQueryClient();
  const cache = queryClient.getQueryCache();
  const read = useCallback(
    () => summarizeStaleQueries(cache.getAll().map((query) => ({ hasObservers: query.getObserversCount() > 0, state: query.state }))),
    [cache]
  );
  const [summary, setSummary] = useState(read);

  useEffect(() => {
    // The cache reports every change of every query: only a different summary re-renders the screen.
    const update = () =>
      setSummary((previous) => {
        const next = read();
        return next.count === previous.count && next.fetching === previous.fetching && next.since === previous.since ? previous : next;
      });
    update();
    // A query is added to the cache while another component renders (useQuery builds it there), so the update waits for the
    // notify tick: setting state during someone else's render is a React error.
    return cache.subscribe(() => notifyManager.schedule(update));
  }, [cache, read]);

  const refetch = useCallback(
    () => queryClient.refetchQueries({ predicate: (query) => isStaleQuery({ hasObservers: query.getObserversCount() > 0, state: query.state }) }),
    [queryClient]
  );

  return { dataUpdatedAt: summary.since, isError: summary.count > 0, isFetching: summary.fetching, refetch };
}
