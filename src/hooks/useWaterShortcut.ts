import { useEffect, useRef } from "react";
import { useHealthNavigation, useHealthRoute } from "../navigation/healthRoutes";
import { Droplet, RotateCcw } from "../components/ui/icons";
import { showToast } from "../store/toast.store";
import { createOnceGuard, latestWaterOf } from "../utils/waterShortcut";
import { todayDay } from "../utils/nutritionDay";
import { useNutritionActions } from "./useNutritionActions";
import { useNutritionDay } from "./useNutritionDay";

/**
 * Handles `health/wasser?add=250` (the launcher shortcut): logs the glass once, clears the param so a re-render or
 * going back never adds it again, and shows a toast with an undo that takes that glass out again. Works offline
 * because it goes through the same outbox as the buttons.
 */
export function useWaterShortcut() {
  const navigation = useHealthNavigation();
  const add = useHealthRoute<"Water">().params?.add;
  const actions = useNutritionActions();
  const today = useNutritionDay(todayDay());
  const guard = useRef(createOnceGuard()).current;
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
      showToast({
        actionIcon: RotateCcw,
        actionLabel: "Rückgängig",
        onAction: () => {
          const entry = latestWaterOf(entries.current, add);
          if (entry) void actions.removeWater(entry);
        },
        icon: Droplet,
        text: `${add} ml Wasser eingetragen`,
        tone: "success"
      });
    });
    // Only a new link may add a glass: the actions and the guard are stable enough, re-running on them would add twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [add]);
}
