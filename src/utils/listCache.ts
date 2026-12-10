type WithId = { id: string };

/**
 * Puts `next` in place of the entry with `id` (a temporary id or the same one), or appends it when that entry is not in
 * the list (anymore). An older copy of `next` elsewhere in the list is dropped, so it never shows twice.
 */
export function replaceById<T extends WithId>(list: T[], id: string, next: T) {
  if (!list.some((entry) => entry.id === id)) return [...list.filter((entry) => entry.id !== next.id), next];
  return list.flatMap((entry) => (entry.id === id ? [next] : entry.id === next.id ? [] : [entry]));
}

/** The list without the entry with `id`. */
export function removeById<T extends WithId>(list: T[], id: string) {
  return list.filter((entry) => entry.id !== id);
}
