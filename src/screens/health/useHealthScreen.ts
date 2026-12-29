import { useEffect, useMemo, useState } from "react";
import { useCopyFromYesterday } from "../../hooks/useMealCopy";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { useNutritionDay, usePrefetchNutritionDay, useWaterGoal } from "../../hooks/useNutritionDay";
import { useNutritionStats } from "../../hooks/useNutritionStats";
import { useWeight } from "../../hooks/useWeight";
import { useIsOnline } from "../../offline/network";
import { showAlert } from "../../store/alert.store";
import { useNutritionOutboxStore } from "../../store/nutritionOutbox.store";
import { showToast } from "../../store/toast.store";
import { Copy } from "../../components/ui/icons";
import { DiaryEntry, Meal } from "../../types";
import { haptic } from "../../utils/haptics";
import { mealEntries } from "../../utils/nutrition";
import { shiftDay, stripDays, todayDay } from "../../utils/nutritionDay";

/** Everything the diary knows apart from its layout: the shown day, its data, the open sheets and what changes it. */
export function useHealthScreen() {
  const today = todayDay();
  const [day, setDay] = useState(today);
  const query = useNutritionDay(day);
  const prefetchDay = usePrefetchNutritionDay();
  const days = useMemo(() => stripDays(day, today), [day, today]);
  const stats = useNutritionStats(days[0], days[days.length - 1]);
  const statsByDay = useMemo(() => new Map((stats.data?.days ?? []).map((entry) => [entry.day, entry])), [stats.data]);
  const weight = useWeight();
  const actions = useNutritionActions();
  const copyFromYesterday = useCopyFromYesterday();
  const online = useIsOnline();
  const pending = useNutritionOutboxStore((state) => state.ops.length);
  const [openEntry, setOpenEntry] = useState<DiaryEntry | null>(null);
  const [menuMeal, setMenuMeal] = useState<Meal | null>(null);
  const [copyMeal, setCopyMeal] = useState<Meal | null>(null);
  const waterGoal = useWaterGoal(day, query.data?.goal.waterMl, query.data?.goal.hotDayBonus);
  const lastWeight = weight.data?.length ? weight.data[weight.data.length - 1].kg : null;
  const data = query.data;

  const prefetchNeighbours = () => {
    prefetchDay(shiftDay(day, -1));
    prefetchDay(shiftDay(day, 1));
  };
  // The neighbours are loaded as soon as a day is shown, so a swipe or a tap on the strip finds them in the cache.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(prefetchNeighbours, [day]);

  const clear = (meal: Meal) => {
    setMenuMeal(null);
    showAlert("Mahlzeit leeren?", "Alle Einträge dieser Mahlzeit werden gelöscht.", [
      { style: "cancel", text: "Abbrechen" },
      {
        onPress: () => {
          haptic.medium();
          void actions.clearMeal(day, meal);
        },
        style: "destructive",
        text: "Leeren"
      }
    ]);
  };

  const copyTo = async (toDay: string, toMeal: Meal) => {
    const from = copyMeal;
    setCopyMeal(null);
    if (!from) return;
    await actions.copyEntries(mealEntries(data, from), toDay, toMeal);
  };

  const copyYesterday = (meal: Meal) => {
    showToast({ icon: Copy, text: "Einträge von gestern werden kopiert" });
    void copyFromYesterday(day, meal);
  };

  return {
    actions,
    clear,
    copyMeal,
    copyTo,
    copyYesterday,
    data,
    day,
    days,
    lastWeight,
    menuMeal,
    online,
    openEntry,
    pending,
    query,
    reload: async () => Promise.all([query.refetch(), stats.refetch(), weight.refetch()]),
    setCopyMeal,
    setDay,
    setMenuMeal,
    setOpenEntry,
    statsByDay,
    today,
    waterGoal
  };
}

export type HealthScreenState = ReturnType<typeof useHealthScreen>;
