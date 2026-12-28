import { fetch as desktopFetch } from "@tauri-apps/plugin-http";
import { isDesktop } from "../web/desktop";

/**
 * Inside the Windows app a request runs in Rust, so no backend has to allow browser requests (CORS). Only the hosts
 * listed in `src-tauri/capabilities/main.json` are reached.
 */
export function appFetch(url: string, init?: RequestInit): Promise<Response> {
  return isDesktop ? desktopFetch(url, init) : fetch(url, init);
}
