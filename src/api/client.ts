import { getApiUrl } from "../store/backend.store";

export { getApiUrl };

type RequestOptions = {
  body?: unknown;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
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

async function sendRequest(path: string, options: RequestOptions, token: string | null | undefined) {
  const url = `${getApiUrl()}${path}`;

  try {
    return await fetch(url, {
      body: options.body ? JSON.stringify(options.body) : undefined,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      method: options.method ?? "GET"
    });
  } catch (error) {
    // Include the URL so "Network request failed" tells which backend could not be reached.
    const reason = error instanceof Error ? error.message : String(error);
    throw new ApiError(`${reason} (${options.method ?? "GET"} ${url})`, 0);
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

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
