import { ApiError } from "../api/client";

/** Shown instead of the technical message when a change could not reach the backend. */
export const OFFLINE_CHANGE_MESSAGE = "Keine Verbindung. Die Änderung wurde nicht gespeichert.";

const NO_RESPONSE_STATUS = 0;

/** True when the request never got an answer (no network, timeout), as opposed to a refusal by the backend. */
export function isNetworkError(error: unknown) {
  return error instanceof ApiError && error.status === NO_RESPONSE_STATUS;
}

/** German text for an alert after a failed change. */
export function userErrorMessage(error: unknown) {
  if (isNetworkError(error)) return OFFLINE_CHANGE_MESSAGE;
  return error instanceof Error ? error.message : "Fehler";
}
