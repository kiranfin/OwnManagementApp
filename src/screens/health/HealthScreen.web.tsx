import { useState } from "react";
import { View } from "react-native";
import { BrushingCard } from "../../components/health/BrushingCard";
import { CalorieSummary } from "../../components/health/CalorieSummary";
import { HealthColumns } from "../../components/health/desktop/HealthColumns";
import { HealthHistory } from "../../components/health/desktop/HealthHistory";
import { SleepSummary, StepsSummary } from "../../components/health/desktop/TrackerRows";
import { HealthSheets } from "../../components/health/HealthSheets";
import { MealSection } from "../../components/health/MealSection";
import { NutritionDayStrip } from "../../components/health/NutritionDayStrip";
import { OfflineBanner } from "../../components/health/OfflineBanner";
import { WaterCard } from "../../components/health/WaterCard";
import { WeightRow } from "../../components/health/WeightRow";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Activity, BookOpen, Plus, Target } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { Meal } from "../../types";
import { defaultMeal, MEAL_ORDER, mealEntries } from "../../utils/nutrition";
import { formatDayTitle, relativeDayLabel } from "../../utils/nutritionDay";
import { HealthScreenState, useHealthScreen } from "./useHealthScreen";

const PAGE_WIDTH = 1240;

type Tab = "diary" | "history";

const TABS: { icon: typeof BookOpen; label: string; value: Tab }[] = [
  { icon: BookOpen, label: "Tagebuch", value: "diary" },
  { icon: Activity, label: "Verlauf", value: "history" }
];

function Diary({ screen }: { screen: HealthScreenState }) {
  const navigation = useHealthNavigation();
  const { actions, copyYesterday, data, day, days, lastWeight, query, setDay, setMenuMeal, setOpenEntry, statsByDay, waterGoal } = screen;
  const addTo = (meal: Meal) => navigation.navigate("FoodSearch", { day, meal });

  const content = () => {
    if (query.isLoading) return <SkeletonRows count={5} />;
    if (!data) {
      return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Tag konnte nicht geladen werden" type="error" />;
    }
    return (
      <HealthColumns
        main={
          <>
            <CalorieSummary day={data} />
            {MEAL_ORDER.map((meal) => (
              <MealSection
                entries={mealEntries(data, meal)}
                key={meal}
                kcal={data.meals.find((entry) => entry.meal === meal)?.kcal ?? 0}
                meal={meal}
                onAdd={() => addTo(meal)}
                onCopyFromYesterday={() => copyYesterday(meal)}
                onMenu={() => setMenuMeal(meal)}
                onOpenEntry={setOpenEntry}
              />
            ))}
          </>
        }
        side={
          <>
            <WaterCard goalMl={waterGoal ?? data.goal.waterMl} ml={data.water.totalMl} onAdd={(ml) => void actions.addWater(day, ml)} onOpen={() => navigation.navigate("Water", { day })} />
            <StepsSummary day={data} />
            <SleepSummary day={day} />
            <BrushingCard day={day} onOpen={() => navigation.navigate("Brushing", { day })} />
            <WeightRow kg={lastWeight} onPress={() => navigation.navigate("Weight")} />
          </>
        }
      />
    );
  };

  return (
    <>
      <NutritionDayStrip days={days} onSelect={setDay} selected={day} stats={statsByDay} />
      <View className={query.isPlaceholderData ? "opacity-50" : ""}>{content()}</View>
    </>
  );
}

/** Health in the Windows app: the diary in two columns, or the last week as four charts. */
export function HealthScreen() {
  const navigation = useHealthNavigation();
  const screen = useHealthScreen();
  const { day, online, pending, reload, today } = screen;
  const [tab, setTab] = useState<Tab>("diary");

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={tab === "diary" ? reload : undefined}>
      <PageHeader
        actions={
          <>
            <View className="w-56">
              <Segmented onChange={setTab} options={TABS} value={tab} />
            </View>
            <IconButton accessibilityLabel="Ziele" icon={Target} onPress={() => navigation.navigate("NutritionGoals")} tone="plain" />
            <Button icon={Plus} onPress={() => navigation.navigate("FoodSearch", { day, meal: defaultMeal() })} size="sm">
              Essen
            </Button>
          </>
        }
        subtitle={tab === "diary" ? `${relativeDayLabel(day, today)}, ${formatDayTitle(day)}` : "Die letzten 7 Tage"}
        title="Health"
      />
      {online ? null : <OfflineBanner pending={pending} />}
      {tab === "diary" ? <Diary screen={screen} /> : <HealthHistory />}
      <HealthSheets screen={screen} />
    </Screen>
  );
}
