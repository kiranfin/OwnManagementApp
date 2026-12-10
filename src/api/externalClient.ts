import { fetchWithTimeout, readError } from "./client";

type ExternalRequestOptions = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Overrides the default timeout of the own backend. */
  timeoutMs?: number;
};

/**
 * The only way to call the CoC and Tischtennis backends. No Bearer token and no 401 refresh, those belong to the
 * own backend. Failed answers become an `ApiError` whose `code` carries the `{ error: { code } }` of the backend.
 */
export async function externalRequest<T>(baseUrl: string, path: string, options: ExternalRequestOptions = {}): Promise<T> {
  const response = await fetchWithTimeout(`${baseUrl}${path}`, {
    headers: { Accept: "application/json", ...options.headers },
    method: "GET",
    signal: options.signal
  }, options.timeoutMs);

  if (!response.ok) {
    throw await readError(response);
  }

  return (await response.json()) as T;
}
