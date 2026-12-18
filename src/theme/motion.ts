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
  /** Screen change in the stacks. */
  page: 320
} as const;

export const easing = {
  /** Things that arrive or move: quick start, soft landing. */
  standard: Easing.bezier(0.2, 0.8, 0.2, 1),
  /** Things that leave. */
  exit: Easing.in(Easing.quad)
};

/** The one spring: snaps back after a drag, pops a check mark. */
export const spring = { damping: 22, stiffness: 240 } as const;
