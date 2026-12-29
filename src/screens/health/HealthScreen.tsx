import { haptic } from "../../utils/haptics";
import { useEffect, useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { BrushingCard } from "../../components/health/BrushingCard";
import { CalorieSummary } from "../../components/health/CalorieSummary";
import { CopyMealSheet } from "../../components/health/CopyMealSheet";
import { SleepCard } from "../../components/health/SleepCard";
import { StepsCard } from "../../components/health/StepsCard";
import { DiaryEntrySheet } from "../../components/health/DiaryEntrySheet";
import { MealMenuSheet } from "../../components/health/MealMenuSheet";
import { MealSection } from "../../components/health/MealSection";
import { NutritionDayStrip } from "../../components/health/NutritionDayStrip";
import { WaterCard } from "../../components/health/WaterCard";
import { Screen } from "../../components/layout/Screen";
import { ChartColumn, ChevronRight, Copy, Scale, Target, WifiOff } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { IconTile } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { DaySwipe } from "../../components/ui/DaySwipe";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { showToast } from "../../store/toast.store";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useCopyFromYesterday } from "../../hooks/useMealCopy";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { useNutritionDay, usePrefetchNutritionDay, useWaterGoal } from "../../hooks/useNutritionDay";
import { useNutritionStats } from "../../hooks/useNutritionStats";
import { useConnectSteps, useStepsConnected } from "../../hooks/useSteps";
import { useWeight } from "../../hooks/useWeight";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { useIsOnline } from "../../offline/network";
import { useNutritionOutboxStore } from "../../store/nutritionOutbox.store";
import { useTokens } from "../../theme/useTokens";
import { DiaryEntry, Meal } from "../../types";
import { formatNumber, MEAL_ORDER, mealEntries } from "../../utils/nutrition";
import { formatDayTitle, relativeDayLabel, shiftDay, stripDays, todayDay } from "../../utils/nutritionDay";
import { PressableScale } from "../../components/ui/PressableScale";

function OfflineBanner({ pending }: { pending: number }) {
  const tokens = useTokens();
  const text = pending > 0 ? `Offline. ${pending} ${pending === 1 ? "Eintrag wird" : "Einträge werden"} gesendet, sobald du wieder online bist.` : "Offline. Änderungen werden gesendet, sobald du wieder online bist.";

  return (
    <View accessibilityRole="alert" className="flex-row items-center gap-3 rounded-md bg-warning-soft p-3">
      <WifiOff color={tokens.warningText} size={18} />
      <Text className="min-w-0 flex-1" tone="warning" variant="bodyS">
        {text}
      </Text>
    </View>
  );
}

function WeightRow({ kg, onPress }: { kg: number | null; onPress: () => void }) {
  const tokens = useTokens();

  return (
    <PressableScale accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 rounded-md border border-line bg-surface px-3.5" onPress={onPress}>
      <IconTile icon={Scale} size={36} tone="plum" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">Gewicht</Text>
        <Text tone="muted" variant="bodyS">
          {kg === null ? "Noch kein Gewicht eingetragen" : `${formatNumber(kg, 1)} kg`}
        </Text>
      </View>
      <ChevronRight color={tokens.inkMuted} size={20} />
    </PressableScale>
  );
}

/** Health: the diary of one day with calories, macros, water, the four meals and the weight. Board "Tagebuch". */
export function HealthScreen() {
  const navigation = useHealthNavigation();
  const today = todayDay();
  // The meals below the rings mount after the slide into the screen has finished.
  const settled = useAfterTransition();
  const [day, setDay] = useState(today);
  const query = useNutritionDay(day);
  const prefetchDay = usePrefetchNutritionDay();
  const days = useMemo(() => stripDays(day, today), [day, today]);
  const stats = useNutritionStats(days[0], days[days.length - 1]);
  const statsByDay = useMemo(() => new Map((stats.data?.days ?? []).map((entry) => [entry.day, entry])), [stats.data]);
  const weight = useWeight();
  const actions = useNutritionActions();
  const copyFromYesterday = useCopyFromYesterday();
  const stepsConnected = useStepsConnected();
  const connectSteps = useConnectSteps();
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

  const addTo = (meal: Meal) => navigation.navigate("FoodSearch", { day, meal });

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

  const body = () => {
    if (query.isLoading) return <SkeletonRows count={5} />;
    if (!data) {
      return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Tag konnte nicht geladen werden" type="error" />;
    }
    return (
      <>
        <CalorieSummary day={data} />
        {Platform.OS === "android" ? <StepsCard connected={stepsConnected} day={data} onConnect={() => void connectSteps()} onOpen={() => navigation.navigate("Steps", { day })} /> : null}
        {Platform.OS === "android" ? <SleepCard day={day} onOpen={() => navigation.navigate("Sleep", { day })} /> : null}
        <BrushingCard day={day} onOpen={() => navigation.navigate("Brushing", { day })} />
        <WaterCard goalMl={waterGoal ?? data.goal.waterMl} ml={data.water.totalMl} onAdd={(ml) => void actions.addWater(day, ml)} onOpen={() => navigation.navigate("Water", { day })} />
        {settled ? MEAL_ORDER.map((meal) => {
          const entries = mealEntries(data, meal);
          return (
            <MealSection
              entries={entries}
              key={meal}
              kcal={data.meals.find((entry) => entry.meal === meal)?.kcal ?? 0}
              meal={meal}
              onAdd={() => addTo(meal)}
              onCopyFromYesterday={() => {
                showToast({ icon: Copy, text: "Einträge von gestern werden kopiert" });
                void copyFromYesterday(day, meal);
              }}
              onMenu={() => setMenuMeal(meal)}
              onOpenEntry={setOpenEntry}
            />
          );
        }) : null}
        {settled ? <WeightRow kg={lastWeight} onPress={() => navigation.navigate("Weight")} /> : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={async () => Promise.all([query.refetch(), stats.refetch(), weight.refetch()])}>
        <ScreenHeader
          actions={
            <>
              <IconButton accessibilityLabel="Verlauf" icon={ChartColumn} onPress={() => navigation.navigate("NutritionHistory")} />
              <IconButton accessibilityLabel="Ziele" icon={Target} onPress={() => navigation.navigate("NutritionGoals")} />
            </>
          }
          onBack={() => navigation.goBack()}
          subtitle={`${relativeDayLabel(day, today)}, ${formatDayTitle(day)}`}
          title="Health"
        />
        {online ? null : <OfflineBanner pending={pending} />}
        <NutritionDayStrip days={days} onSelect={setDay} selected={day} stats={statsByDay} />
        <DaySwipe onStep={(direction) => setDay(shiftDay(day, direction))} pageKey={day} pending={query.isPlaceholderData} slide={false}>
          {body()}
        </DaySwipe>
      </Screen>

      <DiaryEntrySheet
        entry={openEntry}
        onClose={() => setOpenEntry(null)}
        onDelete={(entry) => {
          setOpenEntry(null);
          void actions.removeEntry(entry);
        }}
        onSave={(entry, patch) => {
          setOpenEntry(null);
          void actions.updateEntry(entry, patch);
        }}
      />
      <MealMenuSheet empty={menuMeal ? mealEntries(data, menuMeal).length === 0 : true} meal={menuMeal} onClear={clear} onClose={() => setMenuMeal(null)} onCopy={(meal) => { setMenuMeal(null); setCopyMeal(meal); }} />
      <CopyMealSheet
        count={copyMeal ? mealEntries(data, copyMeal).length : 0}
        fromMeal={copyMeal ?? "LUNCH"}
        kcal={data?.meals.find((entry) => entry.meal === copyMeal)?.kcal ?? 0}
        onClose={() => setCopyMeal(null)}
        onCopy={(toDay, toMeal) => void copyTo(toDay, toMeal)}
        title="Kopieren nach"
        visible={copyMeal !== null}
      />
    </View>
  );
}
