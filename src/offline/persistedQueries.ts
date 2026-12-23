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
  "nutrition",
  "coc",
  "tischtennis",
  "uni",
  "lectures"
] as const;

/** Queries below an allowed root that stay in memory: the running CoC war is live data, club search results are throwaway. */
const MEMORY_ONLY_PREFIXES: readonly (readonly [string, string])[] = [
  ["coc", "war"],
  ["tischtennis", "search"]
];

type QueryLike = { queryKey: readonly unknown[]; state: { status: string } };

/** Only successful queries of the allow list are written to disk. */
export function shouldPersistQuery(query: QueryLike) {
  const [root, kind] = query.queryKey;
  const memoryOnly = MEMORY_ONLY_PREFIXES.some(([memoryRoot, memoryKind]) => memoryRoot === root && memoryKind === kind);
  return query.state.status === "success" && !memoryOnly && PERSISTED_QUERY_ROOTS.some((allowed) => allowed === root);
}
