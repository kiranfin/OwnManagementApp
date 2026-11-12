import { getApiUrl } from "../api/client";

/** Uploaded covers are stored as a path on the backend, covers added by link as a full URL. */
export function isUploadedCover(coverUrl: string | null | undefined) {
  return Boolean(coverUrl && coverUrl.startsWith("/"));
}

/** Image source for a cover. Uploaded covers need the login token, so it is sent as a header. */
export function coverSource(coverUrl: string, token: string) {
  if (!isUploadedCover(coverUrl)) return { uri: coverUrl };
  return { headers: { Authorization: `Bearer ${token}` }, uri: `${getApiUrl()}${coverUrl}` };
}
