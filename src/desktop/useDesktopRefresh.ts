import { useEffect, useId, useRef } from "react";
import { useScreenFocused } from "../hooks/useScreenFocused";
import { useShellStore } from "./shell.store";

/** While its screen is the visible one, `onRefresh` is what the reload button, F5 and Strg R of the Windows app call. */
export function useDesktopRefresh(onRefresh?: () => Promise<unknown>) {
  const id = useId();
  const focused = useScreenFocused();
  const latest = useRef(onRefresh);
  latest.current = onRefresh;
  const reloadable = Boolean(onRefresh);

  useEffect(() => {
    if (!focused || !reloadable) return undefined;
    useShellStore.getState().setRefresh(id, async () => latest.current?.());
    return () => useShellStore.getState().clearRefresh(id);
  }, [focused, id, reloadable]);
}
