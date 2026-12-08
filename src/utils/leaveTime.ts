import { formatTime } from "./transit";

const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;

/** Longest walk to a stop the app accepts, matches the backend. */
export const MAX_WALK_MINUTES = 120;

export type LeaveInfo = {
  /** Clock time to leave at, "08:06". */
  clock: string;
  /** "Los in 12 Min", "Jetzt losgehen" or "Bahn verpasst". */
  label: string;
};

function durationLabel(minutes: number) {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} Min`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return rest ? `${hours} Std. ${rest} Min` : `${hours} Std.`;
}

/**
 * When to leave to catch a departure: the departure minus the walk to the stop.
 * Null without a walking time or a valid departure, then nothing is shown.
 */
export function leaveInfo(departure: string | null | undefined, walkMinutes: number | null | undefined, now = new Date()): LeaveInfo | null {
  if (walkMinutes === null || walkMinutes === undefined || !departure) return null;
  const departureTime = new Date(departure).getTime();
  if (Number.isNaN(departureTime)) return null;

  const leave = new Date(departureTime - walkMinutes * MINUTE_MS);
  const clock = formatTime(leave.toISOString());
  if (departureTime <= now.getTime()) return { clock, label: "Bahn verpasst" };

  // Rounded up, so "Los in 1 Min" stays until the moment has come.
  const minutes = Math.ceil((leave.getTime() - now.getTime()) / MINUTE_MS);
  return { clock, label: minutes <= 0 ? "Jetzt losgehen" : `Los in ${durationLabel(minutes)}` };
}

/** Walking time from the text field: whole minutes 0 to 120, null when empty or invalid. */
export function parseWalkMinutes(value: string) {
  const trimmed = value.trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  const minutes = Number(trimmed);
  return minutes <= MAX_WALK_MINUTES ? minutes : null;
}

/** True when the field is empty (no walking time) or holds a valid number of minutes. */
export function isValidWalkInput(value: string) {
  return value.trim() === "" || parseWalkMinutes(value) !== null;
}
