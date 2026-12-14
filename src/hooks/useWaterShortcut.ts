import { useEffect, useRef, useState } from "react";
import { useHealthNavigation, useHealthRoute } from "../navigation/healthRoutes";
import { ToastValue } from "../components/ui/Toast";
import { createOnceGuard, latestWaterOf } from "../utils/waterShortcut";
import { todayDay } from "../utils/nutritionDay";
import { useNutritionActions } from "./useNutritionActions";
import { useNutritionDay } from "./useNutritionDay";

/**
 * Handles `health/wasser?add=250` (the launcher shortcut): logs the glass once, clears the param so a re-render or
 * going back never adds it again, and returns a toast with an undo that takes that glass out again. Works offline
 * because it goes through the same outbox as the buttons.
 */
export function useWaterShortcut() {
  const navigation = useHealthNavigation();
  const add = useHealthRoute<"Water">().params?.add;
  const actions = useNutritionActions();
  const today = useNutritionDay(todayDay());
  const guard = useRef(createOnceGuard()).current;
  const [toast, setToast] = useState<ToastValue | null>(null);
  const [lastMl, setLastMl] = useState<number | null>(null);
  const entries = useRef(today.data?.water.entries ?? []);
  entries.current = today.data?.water.entries ?? [];

  useEffect(() => {
    if (add === undefined) {
      guard.reset();
      return;
    }
    if (!guard.take(add)) return;

    navigation.setParams({ add: undefined });
    void actions.addWater(todayDay(), add).then((saved) => {
      if (!saved) return;
      setLastMl(add);
      setToast({ id: Date.now(), text: `${add} ml Wasser eingetragen` });
    });
    // Only a new link may add a glass: the actions and the guard are stable enough, re-running on them would add twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [add]);

  const undo = () => {
    const entry = lastMl === null ? null : latestWaterOf(entries.current, lastMl);
    setToast(null);
    if (entry) void actions.removeWater(entry);
  };

  return { hide: () => setToast(null), toast, undo };
}
