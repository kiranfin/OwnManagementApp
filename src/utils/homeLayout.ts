/**
 * Widgets below the todo calendar on Heute. Weather, Bus und Bahn with birthdays and the todo calendar
 * have a fixed place above them, so only these can be reordered.
 */
export type HomeWidgetId = "household" | "uni" | "lectures" | "canteen" | "health" | "steps" | "sleep" | "brushing" | "news" | "watchlist" | "server" | "notes" | "coc" | "tischtennis";

export const defaultHomeWidgetOrder: HomeWidgetId[] = ["household", "uni", "lectures", "canteen", "health", "steps", "sleep", "brushing", "news", "watchlist", "server", "notes", "coc", "tischtennis"];

/** Names in the reorder list. */
export const homeWidgetLabels: Record<HomeWidgetId, string> = {
  brushing: "Zähne",
  canteen: "Mensa",
  coc: "Clash of Clans",
  health: "Health",
  household: "Haushalt",
  lectures: "Vorlesungen",
  news: "Nachrichten",
  notes: "Angeheftete Notizen",
  server: "Server",
  sleep: "Schlaf",
  steps: "Schritte",
  tischtennis: "Tischtennis",
  uni: "Uni",
  watchlist: "Watchlist"
};

const knownIds = new Set<string>(defaultHomeWidgetOrder);

/** Widgets added later that belong next to a related one instead of at the end of a saved layout. */
const PLACE_AFTER: Partial<Record<HomeWidgetId, HomeWidgetId>> = { brushing: "sleep", lectures: "uni", sleep: "steps", steps: "health", uni: "household" };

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

/**
 * Drops unknown ids and duplicates, and adds widgets that are missing (e.g. added in a newer app version): at the end,
 * or right after their related widget (`PLACE_AFTER`).
 */
export function normalizeHomeWidgetOrder(order: unknown): HomeWidgetId[] {
  const result = Array.isArray(order) ? knownUnique(order) : [];
  for (const id of defaultHomeWidgetOrder) {
    if (result.includes(id)) continue;
    const anchor = PLACE_AFTER[id];
    const at = anchor ? result.indexOf(anchor) : -1;
    if (at >= 0) result.splice(at + 1, 0, id);
    else result.push(id);
  }
  return result;
}

/** Swaps the widget with its neighbour in that direction. Widgets not in `visible` (e.g. steps on iOS) are skipped. */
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
