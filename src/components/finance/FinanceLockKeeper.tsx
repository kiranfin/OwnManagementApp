import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useFinanceLockStore } from "../../store/financeLock.store";
import { shouldRelock } from "../../utils/financeLock";

/**
 * Mounted once in the app root. Locks Finanzen again when the app was in the background for a minute, so the module is
 * closed even while none of its screens is open (the Heute tile reads the same lock).
 */
export function FinanceLockKeeper() {
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        backgroundedAt.current = Date.now();
        return;
      }
      if (state === "active") {
        if (shouldRelock(backgroundedAt.current, Date.now())) useFinanceLockStore.getState().lock();
        backgroundedAt.current = null;
      }
    });

    return () => subscription.remove();
  }, []);

  return null;
}
