/**
 * Widgets below the todo calendar on Heute. Weather, Bus und Bahn with birthdays and the todo calendar
 * have a fixed place above them, so only these can be reordered.
 */
export type HomeWidgetId = "household" | "canteen" | "health" | "news" | "watchlist" | "server" | "notes" | "coc" | "tischtennis";

export const defaultHomeWidgetOrder: HomeWidgetId[] = ["household", "canteen", "health", "news", "watchlist", "server", "notes", "coc", "tischtennis"];

/** Names in the reorder list. */
export const homeWidgetLabels: Record<HomeWidgetId, string> = {
  canteen: "Mensa",
  coc: "Clash of Clans",
  health: "Health",
  household: "Haushalt",
  news: "Nachrichten",
  notes: "Angeheftete Notizen",
  server: "Server",
  tischtennis: "Tischtennis",
  watchlist: "Watchlist"
};

const knownIds = new Set<string>(defaultHomeWidgetOrder);

function isWidgetId(value: unknown): value is HomeWidgetId {
  return typeof value === "string" && knownIds.has(value);
}

/** Known ids of a persisted list, without duplicates. Ids of widgets that left the list (e.g. "weather") are dropped. */
function knownUnique(list: unknown[]): HomeWidgetId[] {
  const result: HomeWidgetId[] = [];
  for (const id of list) {
    if (isWidgetId(id) && !result.includes(id)) result.push(id);
  }
  return result;
}

/** Drops unknown ids and duplicates, and appends widgets that are missing (e.g. added in a newer app version). */
export function normalizeHomeWidgetOrder(order: unknown): HomeWidgetId[] {
  const result = Array.isArray(order) ? knownUnique(order) : [];
  for (const id of defaultHomeWidgetOrder) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

/** Swaps the widget with its neighbour in that direction. Widgets not in `visible` (e.g. server without access) are skipped. */
export function moveHomeWidget(order: HomeWidgetId[], id: HomeWidgetId, direction: -1 | 1, visible?: HomeWidgetId[]): HomeWidgetId[] {
  const next = normalizeHomeWidgetOrder(order);
  const from = next.indexOf(id);
  if (from < 0) return next;
  let to = from + direction;
  while (visible && to >= 0 && to < next.length && !visible.includes(next[to])) to += direction;
  if (to < 0 || to >= next.length) return next;
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
