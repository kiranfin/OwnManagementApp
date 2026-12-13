import { WaterEntry } from "../types";

/** Largest amount a link may add in one go (a big bottle), so a broken link cannot log liters. */
const MAX_SHORTCUT_ML = 1000;

/** The millilitres of an `?add=250` link, or null when the value is missing or not a sensible amount. */
export function shortcutMl(value: unknown): number | null {
  const ml = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;

  return Number.isInteger(ml) && ml > 0 && ml <= MAX_SHORTCUT_ML ? ml : null;
}

/**
 * Remembers which links were already handled. A shortcut may reach the screen again (re-render, back navigation, the
 * same params after a focus change), but a glass of water must be logged once per tap on the shortcut.
 */
export function createOnceGuard() {
  let handled: unknown;
  let hasHandled = false;

  return {
    /** True the first time it sees `key` (and again after `reset`), false for the same key afterwards. */
    take(key: unknown) {
      if (hasHandled && handled === key) return false;
      handled = key;
      hasHandled = true;
      return true;
    },
    /** Called when the link params were cleared, so the next tap on the shortcut counts again. */
    reset() {
      hasHandled = false;
      handled = undefined;
    }
  };
}

/** The newest water entry of the day with exactly `ml`, used to take back the glass a shortcut just added. */
export function latestWaterOf(entries: WaterEntry[], ml: number): WaterEntry | null {
  return [...entries].reverse().find((entry) => entry.kind === "WATER" && entry.ml === ml) ?? null;
}
