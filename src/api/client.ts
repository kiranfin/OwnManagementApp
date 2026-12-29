import { getApiUrl } from "../store/backend.store";
import { expiresWithin } from "../utils/jwt";
import { appFetch } from "./transport";

export { getApiUrl };

type RequestOptions = {
  body?: unknown;
  signal?: AbortSignal;
  /** Multipart upload. Replaces `body`, the content type is set by fetch. */
  formData?: FormData;
  /** Overrides the default timeout, e.g. for file uploads. */
  timeoutMs?: number;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  skipAuthRefresh?: boolean;
  token?: string | null;
};

/** Gets a usable access token for a request that holds `staleToken`. Resolves to null when the session is gone. */
type AuthRefreshHandler = (staleToken: string) => Promise<string | null>;

/** A token that ends sooner than this is replaced before the request, instead of sending it, getting a 401 and retrying. */
export const PROACTIVE_REFRESH_MS = 60_000;

let authRefreshHandler: AuthRefreshHandler | null = null;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Machine readable code of CoC and Tischtennis answers (`notInWar`, `rateLimited`), absent for everything else. */
    readonly code?: string
  ) {
    super(message);
  }
}

export function setAuthRefreshHandler(handler: AuthRefreshHandler) {
  authRefreshHandler = handler;
}

type ErrorBody = { error?: { code?: string; message?: string }; message?: string | string[] };

/**
 * Turns a failed response into an `ApiError`. Reads the backend's `{ message }` and the
 * `{ error: { code, message } }` body of its CoC and Tischtennis routes.
 */
export async function readError(response: Response) {
  let message = `Request failed with status ${response.status}`;
  let code: string | undefined;

  try {
    const body = (await response.json()) as ErrorBody;
    code = body.error?.code;
    const text = body.error?.message ?? body.message;
    message = Array.isArray(text) ? text.join("\n") : text ?? message;
  } catch {
    // Keep the generic message when the backend returns no JSON body.
  }

  return new ApiError(message, response.status, code);
}

// Without a timeout an unreachable host (wrong IP, PC asleep, other network) keeps a request pending
// until the OS gives up, which can take minutes and leaves the app stuck on a spinner.
export const REQUEST_TIMEOUT_MS = 10_000;

/** `appFetch` with a timeout. Network failures and timeouts become an `ApiError` with status 0 that names the URL. */
export async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  // A caller's signal (query cancellation) aborts the same request.
  init.signal?.addEventListener("abort", () => controller.abort());

  try {
    return await appFetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    // Include the URL so "Network request failed" tells which backend could not be reached.
    const reason = controller.signal.aborted
      ? `Timeout after ${timeoutMs / 1000}s`
      : error instanceof Error
        ? error.message
        : String(error);
    throw new ApiError(`${reason} (${init.method ?? "GET"} ${url})`, 0);
  } finally {
    clearTimeout(timeout);
  }
}

function sendRequest(path: string, options: RequestOptions, token: string | null | undefined) {
  return fetchWithTimeout(
    `${getApiUrl()}${path}`,
    {
      body: options.formData ?? (options.body ? JSON.stringify(options.body) : undefined),
      headers: {
        Accept: "application/json",
        ...(options.body && !options.formData ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      method: options.method ?? "GET",
      signal: options.signal
    },
    options.timeoutMs
  );
}

/** The token to send: a replacement when the given one is about to end (one refresh is shared by all requests waiting). */
async function tokenForRequest(options: RequestOptions) {
  const { token } = options;
  if (!token || options.skipAuthRefresh || !authRefreshHandler || !expiresWithin(token, PROACTIVE_REFRESH_MS)) return token;
  return (await authRefreshHandler(token)) ?? token;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await tokenForRequest(options);
  let response = await sendRequest(path, options, token);

  if (response.status === 401 && token && !options.skipAuthRefresh && authRefreshHandler) {
    const refreshedToken = await authRefreshHandler(token);

    if (refreshedToken) {
      response = await sendRequest(path, options, refreshedToken);
    }
  }

  if (!response.ok) {
    throw await readError(response);
  }

  // The backend answers a `null` result (for example "no household yet") with an empty body, not with "null".
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}
