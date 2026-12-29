import { useDesktopRefresh } from "../desktop/useDesktopRefresh";

/**
 * A mouse cannot pull: the Windows app reloads with its button, F5 or Strg R. So there is no control to put on the list,
 * the reload is only handed to the shell.
 */
export function usePullRefreshControl(onRefresh: () => Promise<unknown>) {
  useDesktopRefresh(onRefresh);
  return undefined;
}
