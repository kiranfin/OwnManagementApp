import { Easing } from "react-native-reanimated";

// Shared motion tokens. Every animation uses these so the whole app moves the same way (see DESIGN.md, Animation).

/** Durations in milliseconds. */
export const duration = {
  /** Press feedback, small state changes. */
  fast: 150,
  /** Fades, toasts, scrims, swipe commits. */
  base: 220,
  /** Sheets sliding in and out. */
  slow: 360,
  /** About as long as the native screen change of the stacks, used as a fallback when it does not report its end. */
  page: 320
} as const;

/** Delay between neighbours that fill one after the other (water segments), in milliseconds. */
export const stagger = 25;

export const easing = {
  /** Things that arrive or move: quick start, soft landing. */
  standard: Easing.bezier(0.2, 0.8, 0.2, 1),
  /** Things that leave. */
  exit: Easing.in(Easing.quad),
  /** Countdowns, which must run at an even pace (the undo bar of a toast). */
  linear: Easing.linear
};

/** The one spring: snaps back after a drag, pops a check mark. */
export const spring = { damping: 22, stiffness: 240 } as const;

/**
 * Ease out for values that are animated on the JS thread (numbers counting to a new value), where Reanimated's easing
 * objects do not apply. Quick start, soft landing, like `easing.standard`.
 */
export function easeOutJs(progress: number) {
  return 1 - (1 - progress) ** 3;
}
