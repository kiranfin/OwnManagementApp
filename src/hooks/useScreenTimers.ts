import { useIsFocused } from "@react-navigation/native";
import { useEffect, useState } from "react";

/**
 * `ms` while the screen is visible, otherwise false. Tab screens and screens under a pushed one stay mounted, without
 * this they would keep polling the backend while nobody looks. A hidden app stops polling through the focus manager.
 */
export function useFocusedPollInterval(ms: number) {
  return useIsFocused() ? ms : false;
}

/** Re-renders the screen every `ms` while it is visible, for texts that depend on the clock ("in 3 Min.", "fällig"). */
export function useClockTick(ms: number) {
  const focused = useIsFocused();
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!focused) return;
    const interval = setInterval(() => setTick((tick) => tick + 1), ms);
    return () => clearInterval(interval);
  }, [focused, ms]);
}
