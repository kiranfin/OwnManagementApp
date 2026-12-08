import { getApiUrl } from "../store/backend.store";

export { getApiUrl };

type RequestOptions = {
  body?: unknown;
  /** Multipart upload. Replaces `body`, the content type is set by fetch. */
  formData?: FormData;
  /** Overrides the default timeout, e.g. for file uploads. */
  timeoutMs?: number;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  skipAuthRefresh?: boolean;
  token?: string | null;
};

type AuthRefreshHandler = () => Promise<string | null>;

let authRefreshHandler: AuthRefreshHandler | null = null;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

export function setAuthRefreshHandler(handler: AuthRefreshHandler) {
  authRefreshHandler = handler;
}

async function readError(response: Response) {
  let message = `Request failed with status ${response.status}`;

  try {
    const error = (await response.json()) as { message?: string | string[] };
    message = Array.isArray(error.message) ? error.message.join("\n") : error.message ?? message;
  } catch {
    // Keep the generic message when the backend returns no JSON body.
  }

  return new ApiError(message, response.status);
}

// Without a timeout an unreachable host (wrong IP, PC asleep, other network) keeps a request pending
// until the OS gives up, which can take minutes and leaves the app stuck on a spinner.
const REQUEST_TIMEOUT_MS = 10_000;

async function sendRequest(path: string, options: RequestOptions, token: string | null | undefined) {
  const url = `${getApiUrl()}${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      body: options.formData ?? (options.body ? JSON.stringify(options.body) : undefined),
      headers: {
        Accept: "application/json",
        ...(options.body && !options.formData ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      method: options.method ?? "GET",
      signal: controller.signal
    });
  } catch (error) {
    // Include the URL so "Network request failed" tells which backend could not be reached.
    const reason = controller.signal.aborted
      ? `Timeout after ${timeoutMs / 1000}s`
      : error instanceof Error
        ? error.message
        : String(error);
    throw new ApiError(`${reason} (${options.method ?? "GET"} ${url})`, 0);
  } finally {
    clearTimeout(timeout);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await sendRequest(path, options, options.token);

  if (response.status === 401 && options.token && !options.skipAuthRefresh && authRefreshHandler) {
    const refreshedToken = await authRefreshHandler();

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
