/** The part of a TanStack query that decides whether its data on screen is out of date. */
export type QueryFacts = {
  hasObservers: boolean;
  state: { data: unknown; dataUpdatedAt: number; fetchStatus: "fetching" | "idle" | "paused"; status: "error" | "pending" | "success" };
};

/** A query that failed to refresh while it still has data on screen and something shows it. */
export function isStaleQuery(query: QueryFacts) {
  return query.hasObservers && query.state.status === "error" && query.state.data !== undefined;
}

/** How many shown queries are out of date, since when (the oldest data), and whether a retry is already running. */
export function summarizeStaleQueries(queries: QueryFacts[]) {
  const stale = queries.filter(isStaleQuery);
  return {
    count: stale.length,
    fetching: stale.some((query) => query.state.fetchStatus === "fetching"),
    since: stale.reduce((oldest, query) => (oldest === 0 ? query.state.dataUpdatedAt : Math.min(oldest, query.state.dataUpdatedAt)), 0)
  };
}
