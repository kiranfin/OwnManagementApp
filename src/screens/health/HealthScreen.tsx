import { Platform, View } from "react-native";
import { BrushingCard } from "../../components/health/BrushingCard";
import { CalorieSummary } from "../../components/health/CalorieSummary";
import { HealthSheets } from "../../components/health/HealthSheets";
import { MealSection } from "../../components/health/MealSection";
import { NutritionDayStrip } from "../../components/health/NutritionDayStrip";
import { OfflineBanner } from "../../components/health/OfflineBanner";
import { SleepCard } from "../../components/health/SleepCard";
import { StepsCard } from "../../components/health/StepsCard";
import { WaterCard } from "../../components/health/WaterCard";
import { WeightRow } from "../../components/health/WeightRow";
import { Screen } from "../../components/layout/Screen";
import { DaySwipe } from "../../components/ui/DaySwipe";
import { ChartColumn, Target } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useConnectSteps, useStepsConnected } from "../../hooks/useSteps";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { Meal } from "../../types";
import { MEAL_ORDER, mealEntries } from "../../utils/nutrition";
import { formatDayTitle, relativeDayLabel, shiftDay } from "../../utils/nutritionDay";
import { useHealthScreen } from "./useHealthScreen";

/** Health: the diary of one day with calories, macros, water, the four meals and the weight. Board "Tagebuch". */
export function HealthScreen() {
  const navigation = useHealthNavigation();
  // The meals below the rings mount after the slide into the screen has finished.
  const settled = useAfterTransition();
  const screen = useHealthScreen();
  const { actions, data, day, days, lastWeight, online, pending, query, reload, setDay, statsByDay, today, waterGoal } = screen;
  const { copyYesterday, setMenuMeal, setOpenEntry } = screen;
  const stepsConnected = useStepsConnected();
  const connectSteps = useConnectSteps();

  const addTo = (meal: Meal) => navigation.navigate("FoodSearch", { day, meal });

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
              onCopyFromYesterday={() => copyYesterday(meal)}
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
      <Screen onRefresh={reload}>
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

      <HealthSheets screen={screen} />
    </View>
  );
}
