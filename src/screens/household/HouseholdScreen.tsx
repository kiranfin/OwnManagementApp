import { useState } from "react";
import { View } from "react-native";
import { HouseholdSheets } from "../../components/household/HouseholdSheets";
import { HouseholdTaskTile } from "../../components/household/HouseholdTaskTile";
import { Screen } from "../../components/layout/Screen";
import { Fab } from "../../components/ui/Fab";
import { Clock3 } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { HouseholdRouteParams, useHouseholdScreen } from "./useHouseholdScreen";

/** Space between the tiles, matches `gap-3`. */
const GRID_GAP = 12;

type HouseholdScreenProps = {
  navigation?: { goBack(): void };
  route?: { params?: HouseholdRouteParams };
};

/** Haushalt: routines as a two column grid of status tinted tiles, create and edit sheets. */
export function HouseholdScreen({ navigation, route }: HouseholdScreenProps) {
  const screen = useHouseholdScreen(route?.params);
  const { actions, inHousehold, setCreateOpen, setSelectedTask, sortedTasks, summary, tasks } = screen;
  // Tiles get an exact half of the measured width, so a lone tile in the last row is as wide as the others.
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth > 0 ? (gridWidth - GRID_GAP) / 2 : undefined;

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError && !tasks.data) {
    return <StateView actionLabel="Erneut versuchen" message={tasks.error.message} onAction={() => tasks.refetch()} title="Haushalt konnte nicht geladen werden" type="error" />;
  }

  return (
    <View className="flex-1">
      <Screen fab onRefresh={() => tasks.refetch()}>
        <ScreenHeader
          onBack={() => navigation?.goBack()}
          subtitle={summary}
          title="Haushalt"
        />
        <StaleNotice query={tasks} />

        {sortedTasks.length === 0 ? (
          <StateView actionLabel="Routine anlegen" icon={Clock3} message="Lege eine Aufgabe an und hake sie im Raster ab." onAction={() => setCreateOpen(true)} title="Noch keine Routinen" />
        ) : (
          <View className="flex-row flex-wrap gap-3" onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
            {tileWidth
              ? sortedTasks.map((task) => (
                  <View key={task.id} style={{ width: tileWidth }}>
                    <HouseholdTaskTile
                      loading={actions.completing.has(task.id)}
                      onComplete={() => actions.complete(task)}
                      onOpen={() => setSelectedTask(task)}
                      showPeople={inHousehold}
                      task={task}
                    />
                  </View>
                ))
              : null}
          </View>
        )}
      </Screen>

      <View className="absolute inset-x-4 bottom-4">
        <Fab label="Aufgabe" onPress={() => setCreateOpen(true)} />
      </View>

      <HouseholdSheets screen={screen} />
    </View>
  );
}
