/** Module of a push message (shared entries, Uni, Finanzen), as the backend sends it in `data`. */
type PushModule = "finance" | "household" | "shopping" | "uni";

const ROUTES: Record<PushModule, { link: string; queryRoots: string[] }> = {
  // A finance message always means a connection needs the person (approval or a new login), so it opens Verbindungen. The PIN gate stays in front.
  finance: { link: "finanzen/verbindungen", queryRoots: ["finance"] },
  household: { link: "haushalt", queryRoots: ["household", "dashboard"] },
  shopping: { link: "einkauf", queryRoots: ["shopping-lists", "dashboard"] },
  uni: { link: "uni", queryRoots: ["uni", "todos", "dashboard"] }
};

function moduleOf(data: unknown): PushModule | null {
  const module = data && typeof data === "object" ? (data as { module?: unknown }).module : undefined;
  return module === "finance" || module === "household" || module === "shopping" || module === "uni" ? module : null;
}

/** Deep link path (`einkauf`, `haushalt`) a tapped message opens, null for anything else. */
export function pushLinkPath(data: unknown) {
  const module = moduleOf(data);
  return module ? ROUTES[module].link : null;
}

/** Query roots to refetch when a message arrives, so an open screen shows the change at once. */
export function pushQueryRoots(data: unknown) {
  const module = moduleOf(data);
  return module ? ROUTES[module].queryRoots : [];
}
