import { ApiError } from "../api/client";

const MAX_RETRIES = 1;
const FIRST_CLIENT_ERROR = 400;
const FIRST_SERVER_ERROR = 500;
const NO_RESPONSE_STATUS = 0;

/**
 * Whether a failed query is tried once more. A 4xx answer (missing, forbidden, invalid) would only repeat, and a
 * timeout already cost the full request time, so a retry would double the wait (about 21 s instead of 10 s) before the
 * error or the stale line shows. Everything else (5xx, no connection) gets one more try.
 */
export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (failureCount >= MAX_RETRIES) return false;
  if (!(error instanceof ApiError)) return true;
  if (error.status >= FIRST_CLIENT_ERROR && error.status < FIRST_SERVER_ERROR) return false;
  return !(error.status === NO_RESPONSE_STATUS && error.message.startsWith("Timeout"));
}
