import { View } from "react-native";
import { useDesktopRefresh } from "../../../desktop/useDesktopRefresh";
import { useHealthNavigation } from "../../../navigation/healthRoutes";
import { Button } from "../../ui/Button";
import { SkeletonRows } from "../../ui/Skeleton";
import { StateView } from "../../ui/StateView";
import { useHealthWeek } from "./useHealthWeek";
import { WeekCharts } from "./WeekCharts";

/** Verlauf inside the Health page of the window, with the way to the month and the macro split. */
export function HealthHistory() {
  const navigation = useHealthNavigation();
  const week = useHealthWeek();
  useDesktopRefresh(week.reload);

  if (week.loading) return <SkeletonRows count={4} />;
  if (week.error) return <StateView actionLabel="Erneut versuchen" message={week.error.message} onAction={() => void week.reload()} title="Verlauf konnte nicht geladen werden" type="error" />;

  return (
    <View className="gap-3">
      <WeekCharts charts={week.charts} />
      <View className="self-start">
        <Button onPress={() => navigation.navigate("NutritionHistory")} size="sm" variant="secondary">
          Monat und Verteilung
        </Button>
      </View>
    </View>
  );
}
