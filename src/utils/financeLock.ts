/** The PIN is four digits, like the code boxes of the mockup. */
export const PIN_LENGTH = 4;

/** The module locks again when the app was this long in the background. */
export const LOCK_AFTER_MS = 60 * 1000;

/** Wrong tries that are free, after that the waits start. */
export const FREE_TRIES = 5;
const FIRST_WAIT_MS = 30 * 1000;
const NEXT_WAIT_MS = 2 * 60 * 1000;

export const isValidPin = (value: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(value);

/** True when the app was away long enough that the module should ask for the PIN again. */
export function shouldRelock(backgroundedAt: number | null, now: number) {
  return backgroundedAt !== null && now - backgroundedAt >= LOCK_AFTER_MS;
}

/**
 * How long to wait after the n-th wrong try: nothing for the first four, 30 seconds after the fifth,
 * 2 minutes after every further one.
 */
export function waitAfterFailures(failedTries: number) {
  if (failedTries < FREE_TRIES) return 0;
  return failedTries === FREE_TRIES ? FIRST_WAIT_MS : NEXT_WAIT_MS;
}

/** Seconds left of a wait, rounded up, 0 when it is over. */
export function secondsLeft(lockedUntil: number, now: number) {
  return Math.max(0, Math.ceil((lockedUntil - now) / 1000));
}

/** "30 Sekunden" or "1:45 Minuten", the text under the boxes while the pad is blocked. */
export function waitText(seconds: number) {
  if (seconds < 60) return `${seconds} ${seconds === 1 ? "Sekunde" : "Sekunden"}`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} Minuten`;
}
