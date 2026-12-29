import { DesktopTaskTile } from "../../components/household/desktop/DesktopTaskTile";
import { HouseholdSheets } from "../../components/household/HouseholdSheets";
import { householdGroups } from "../../components/household/householdTask";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Clock3, Plus } from "../../components/ui/icons";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { HouseholdRouteParams, useHouseholdScreen } from "./useHouseholdScreen";

const PAGE_WIDTH = 1240;
const GRID = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" } as const;

/** Haushalt in the Windows app: the routines as wide tiles grouped by when they are due, details in the side panel. */
export function HouseholdScreen({ route }: { route?: { params?: HouseholdRouteParams } }) {
  const screen = useHouseholdScreen(route?.params);
  const { actions, inHousehold, selectedTask, setCreateOpen, setSelectedTask, sortedTasks, summary, tasks } = screen;

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError && !tasks.data) {
    return <StateView actionLabel="Erneut versuchen" message={tasks.error.message} onAction={() => tasks.refetch()} title="Haushalt konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => tasks.refetch()}>
      <PageHeader
        actions={
          <Button icon={Plus} onPress={() => setCreateOpen(true)} size="sm">
            Aufgabe
          </Button>
        }
        subtitle={summary}
        title="Haushalt"
      />
      <StaleNotice query={tasks} />

      {sortedTasks.length === 0 ? (
        <StateView actionLabel="Routine anlegen" icon={Clock3} message="Lege eine Aufgabe an und hake sie im Raster ab." onAction={() => setCreateOpen(true)} title="Noch keine Routinen" />
      ) : (
        householdGroups(sortedTasks).map((group) => (
          <section key={group.title}>
            <Text className="pb-2.5" variant="h6">
              {group.title}{" "}
              <Text tabular tone="muted" variant="h6">
                {group.tasks.length}
              </Text>
            </Text>
            <div style={GRID}>
              {group.tasks.map((task) => (
                <DesktopTaskTile
                  key={task.id}
                  loading={actions.completing.has(task.id)}
                  onComplete={() => actions.complete(task)}
                  onOpen={() => setSelectedTask(task)}
                  selected={selectedTask?.id === task.id}
                  showPeople={inHousehold}
                  task={task}
                />
              ))}
            </div>
          </section>
        ))
      )}

      <HouseholdSheets beside screen={screen} />
    </Screen>
  );
}
