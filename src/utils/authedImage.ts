import { getApiUrl } from "../api/client";

/** Image source for a file on the backend (a cover, a profile picture). It needs the login token, so it is sent as a header. */
export function authedImageSource(path: string, token: string) {
  return { headers: { Authorization: `Bearer ${token}` }, uri: `${getApiUrl()}${path}` };
}
