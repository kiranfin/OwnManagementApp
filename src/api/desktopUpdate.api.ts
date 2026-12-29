import { apiRequest } from "./client";

/** A newer version of the Windows app on the own server. */
export type DesktopUpdate = { notes: string; version: string };

export const desktopUpdateApi = {
  /** Null when `currentVersion` is the newest one (the server answers with an empty 204). */
  check: async (token: string, currentVersion: string) =>
    (await apiRequest<DesktopUpdate | undefined>(`/desktop/update?current_version=${currentVersion}`, { token })) ?? null
};
