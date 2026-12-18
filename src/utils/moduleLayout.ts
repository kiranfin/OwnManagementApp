/**
 * Order and visibility of the tiles on the Module page. Both are stored as plain id lists, so a module that is
 * added in a newer app version shows up at the end and a removed one is dropped without any migration.
 */

/** Drops unknown ids and duplicates, and appends the ids that are missing in their default position. */
export function normalizeModuleOrder(order: unknown, defaults: string[]): string[] {
  const known = new Set(defaults);
  const result: string[] = [];
  if (Array.isArray(order)) {
    for (const id of order) {
      if (typeof id === "string" && known.has(id) && !result.includes(id)) result.push(id);
    }
  }
  for (const id of defaults) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

/** Known ids of the hidden list, without duplicates. Anything that is not a list means nothing is hidden. */
export function normalizeHiddenModules(hidden: unknown, defaults: string[]): string[] {
  const known = new Set(defaults);
  if (!Array.isArray(hidden)) return [];
  return hidden.filter((id, index): id is string => typeof id === "string" && known.has(id) && hidden.indexOf(id) === index);
}

/** Swaps the module with its neighbour in that direction. Ids not in `visible` (e.g. modules the user hid) are skipped. */
export function moveModule(order: string[], id: string, direction: -1 | 1, visible?: string[]): string[] {
  const next = [...order];
  const from = next.indexOf(id);
  if (from < 0) return next;
  let to = from + direction;
  while (visible && to >= 0 && to < next.length && !visible.includes(next[to])) to += direction;
  if (to < 0 || to >= next.length) return next;
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Adds the id to the hidden list, or removes it when it is already there. */
export function toggleHiddenModule(hidden: string[], id: string): string[] {
  return hidden.includes(id) ? hidden.filter((entry) => entry !== id) : [...hidden, id];
}
