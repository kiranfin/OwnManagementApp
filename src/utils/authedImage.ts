import { getApiUrl } from "../api/client";

/** An image address, with the headers it needs. Drawn by `AuthedImage`. */
export type AuthedSource = { headers?: Record<string, string>; uri: string };

/** Image source for a file on the backend (a cover, a profile picture). It needs the login token, so it is sent as a header. */
export function authedImageSource(path: string, token: string): AuthedSource {
  return { headers: { Authorization: `Bearer ${token}` }, uri: `${getApiUrl()}${path}` };
}
