import { Dispatch, SetStateAction, useEffect, useState } from "react";

/** The values of this app session, by key. Gone when the app is closed, on purpose: a filter is a habit of the moment, not a setting. */
const memory = new Map<string, unknown>();

/** Forgets everything remembered. For tests. */
export function clearRememberedState() {
  memory.clear();
}

/**
 * `useState` for a filter or tab that comes back as the user left it when they return to the screen (until the app is closed).
 * The key names the screen and the value, e.g. "todos.lane".
 */
export function useRememberedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => (memory.has(key) ? (memory.get(key) as T) : initial));

  useEffect(() => {
    memory.set(key, value);
  }, [key, value]);

  return [value, setValue];
}
