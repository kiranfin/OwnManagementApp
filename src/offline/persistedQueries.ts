/**
 * First key of every query that is kept on the device. Transit live data and the server monitor are left out
 * on purpose: a stale departure time or server status is worse than none.
 */
export const PERSISTED_QUERY_ROOTS = [
  "todos",
  "household",
  "households",
  "shopping-lists",
  "notes",
  "birthdays",
  "watchlist",
  "weather",
  "canteen",
  "dashboard",
  "news",
  "nutrition"
] as const;

type QueryLike = { queryKey: readonly unknown[]; state: { status: string } };

/** Only successful queries of the allow list are written to disk. */
export function shouldPersistQuery(query: QueryLike) {
  return query.state.status === "success" && PERSISTED_QUERY_ROOTS.some((root) => root === query.queryKey[0]);
}
