import { isTauri } from "@tauri-apps/api/core";

/** Whether the web build runs inside the Windows app. `npm run web` in a plain browser does not. */
export const isDesktop = isTauri();
