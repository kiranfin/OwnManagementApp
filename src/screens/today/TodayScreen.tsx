import { useQueryClient } from "@tanstack/react-query";
import { Fragment, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { TodayBirthdayWidget } from "../../components/birthdays/TodayBirthdayWidget";
import { TodayCanteenWidget } from "../../components/canteen/TodayCanteenWidget";
import { TodayCocWidget } from "../../components/coc/TodayCocWidget";
import { TodayHealthWidget } from "../../components/health/TodayHealthWidget";
import { TodayStepsWidget } from "../../components/health/TodayStepsWidget";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { TodayUniWidget } from "../../components/uni/TodayUniWidget";
import { TodayHouseholdWidget } from "../../components/household/TodayHouseholdWidget";
import { Screen } from "../../components/layout/Screen";
import { TodayNewsWidget } from "../../components/news/TodayNewsWidget";
import { TodayNotesWidget } from "../../components/notes/TodayNotesWidget";
import { TodayServerWidget } from "../../components/server/TodayServerWidget";
import { TodayReorderList } from "../../components/today/TodayReorderList";
import { TodayWidgetGrid } from "../../components/today/TodayWidget";
import { TodayTodoCalendarCard } from "../../components/todos/TodayTodoCalendarCard";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { TodayTischtennisWidget } from "../../components/tischtennis/TodayTischtennisWidget";
import { TodayTransitWidget } from "../../components/transit/TodayTransitWidget";
import { DayHeader } from "../../components/ui/DayHeader";
import { IconButton } from "../../components/ui/IconButton";
import { ArrowUpDown, Check } from "../../components/ui/icons";
import { StateView } from "../../components/ui/StateView";
import { TodayWatchlistWidget } from "../../components/watchlist/TodayWatchlistWidget";
import { TodayWeatherWidget } from "../../components/weather/TodayWeatherWidget";
import { useBirthdays } from "../../hooks/useBirthdays";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useClockTick } from "../../hooks/useScreenTimers";
import { useServerAccess } from "../../hooks/useServer";
import { useTodayHousehold } from "../../hooks/useTodayHousehold";
import { useTodayTransit } from "../../hooks/useTodayTransit";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useHomeLayoutStore } from "../../store/homeLayout.store";
import { birthdaysSoon } from "../../utils/birthdays";
import { HomeWidgetId, normalizeHomeWidgetOrder } from "../../utils/homeLayout";
import { openNewsItem } from "../../utils/news";

/** Navigation of the Heute stack. Typed loosely on purpose until the stack param lists are shared. */
type TodayNavigation = {
  addListener(event: "focus", listener: () => void): () => void;
  navigate(route: string, params?: object): void;
};

const MINUTE_TICK_MS = 30_000;
const REFRESH_KEYS = ["todos", "household", "birthdays", "canteen", "nutrition", "news", "watchlist", "server", "weather", "coc", "tischtennis", "uni"];

/**
 * Heute: the date, weather, Bus und Bahn next to a birthday (full width when nobody has one), the todo calendar
 * for two weeks and colored widgets below it, which can be reordered.
 */
export function TodayScreen({ navigation }: { navigation: TodayNavigation }) {
  const queryClient = useQueryClient();
  const dashboard = useDashboardToday();
  const todos = useTodos();
  const birthdays = useBirthdays();
  const todoActions = useTodoActions();
  const transit = useTodayTransit();
  const household = useTodayHousehold(dashboard.data?.household);
  const layout = useHomeLayoutStore();
  const canSeeServer = useServerAccess().data?.allowed === true;
  // The server widget is owner only and steps need Health Connect (Android). Otherwise they are left out, also in reorder mode.
  const order = useMemo(
    () =>
      normalizeHomeWidgetOrder(layout.order).filter((id) => (id !== "server" || canSeeServer) && (id !== "steps" || Platform.OS === "android")),
    [canSeeServer, layout.order]
  );
  const [editing, setEditing] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(null);
  const { readLocation } = transit;

  useClockTick(MINUTE_TICK_MS);

  useEffect(() => {
    // Coming back to Heute only reloads departures that are older than their stale time, not on every tab switch.
    return navigation.addListener("focus", () => {
      void readLocation();
      void queryClient.refetchQueries({ queryKey: ["transit", "overview", "today"], stale: true, type: "active" });
    });
  }, [navigation, queryClient, readLocation]);

  const refresh = useCallback(async () => {
    // The location is read in the background. Waiting for a GPS fix would keep the pull spinner open for long.
    void readLocation();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] }),
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] }),
      ...REFRESH_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
    ]);
  }, [queryClient, readLocation]);

  const data = dashboard.data;
  const fallbackTodos = useMemo(() => [...(data?.todos.main ?? []), ...(data?.todos.side ?? []), ...(data?.todos.uniWork ?? [])], [data]);
  const todoList = todos.data ?? fallbackTodos;
  const selectedTodo = todoList.find((todo) => todo.id === selectedTodoId) ?? null;
  const openTodo = (id: string) => setSelectedTodoId(id);

  const soonBirthdays = birthdaysSoon(birthdays.data ?? []);
  const hasBirthday = soonBirthdays.today.length > 0 || soonBirthdays.tomorrow.length > 0;
  const completeUniDeadline = (todoId: string) => {
    const todo = todoList.find((entry) => entry.id === todoId);
    if (todo) todoActions.toggle(todo);
  };
  const widgets: Record<HomeWidgetId, () => ReactNode> = {
    canteen: () => <TodayCanteenWidget onPress={() => navigation.navigate("Canteen")} />,
    coc: () => <TodayCocWidget onPress={() => navigation.navigate("Coc")} />,
    health: () => <TodayHealthWidget onOpen={() => navigation.navigate("Health")} />,
    household: () => (
      <TodayHouseholdWidget
        loading={household.completing}
        onComplete={household.complete}
        onOpen={household.select}
        onShowAll={() => navigation.navigate("Household")}
        tasks={household.tasks}
      />
    ),
    news: () => <TodayNewsWidget onOpenItem={(item) => openNewsItem(navigation, item)} onShowAll={() => navigation.navigate("News")} />,
    notes: () => (
      <TodayNotesWidget notes={data?.notes.pinned ?? []} onOpen={(note) => navigation.navigate("NoteDetail", { noteId: note.id })} onShowAll={() => navigation.navigate("NotesList")} />
    ),
    steps: () => <TodayStepsWidget onOpen={() => navigation.navigate("Steps")} />,
    server: () => (canSeeServer ? <TodayServerWidget onPress={() => navigation.navigate("Server")} /> : null),
    tischtennis: () => <TodayTischtennisWidget onPress={() => navigation.navigate("Tischtennis")} />,
    uni: () => <TodayUniWidget onComplete={completeUniDeadline} onOpen={() => navigation.navigate("Uni")} />,
    watchlist: () => <TodayWatchlistWidget onPress={() => navigation.navigate("Watchlist")} />
  };

  if (dashboard.isLoading) return <StateView title="Dashboard wird geladen" type="loading" />;
  if (dashboard.isError) {
    return <StateView actionLabel="Erneut versuchen" message={dashboard.error.message} onAction={() => void dashboard.refetch()} title="Dashboard konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen onRefresh={refresh}>
      <DayHeader
        action={<IconButton accessibilityLabel={editing ? "Anordnen beenden" : "Widgets anordnen"} active={editing} icon={editing ? Check : ArrowUpDown} onPress={() => setEditing((value) => !value)} />}
        date={new Date()}
      />

      {editing ? (
        <TodayReorderList onMove={(id, direction) => layout.move(id, direction, order)} onReset={layout.reset} order={order} />
      ) : (
        <>
          <TodayWeatherWidget onPress={() => navigation.navigate("Weather")} />
          <TodayWidgetGrid>
            <TodayTransitWidget
              departures={transit.departures}
              emptyText={transit.emptyText}
              onPress={() => navigation.navigate("Transit")}
              placeName={transit.placeName}
              walkMinutes={transit.walkMinutes}
              wide={!hasBirthday}
            />
            {hasBirthday ? <TodayBirthdayWidget onPress={() => navigation.navigate("Birthdays")} today={soonBirthdays.today} tomorrow={soonBirthdays.tomorrow} /> : null}
          </TodayWidgetGrid>
          <TodayTodoCalendarCard
            onCreate={todoActions.create}
            onDelete={(todo) => todoActions.confirmRemove(todo)}
            onMoveToTomorrow={todoActions.moveToTomorrow}
            onOpen={(todo) => openTodo(todo.id)}
            onShowAll={() => navigation.navigate("TodosList")}
            onToggle={todoActions.toggle}
            todos={todoList}
          />
          <TodayWidgetGrid>
            {order.map((id) => (
              <Fragment key={id}>{widgets[id]()}</Fragment>
            ))}
          </TodayWidgetGrid>
        </>
      )}

      <TodoDetailSheet
        onClose={() => setSelectedTodoId(null)}
        onDelete={(todo) => todoActions.confirmRemove(todo, () => setSelectedTodoId(null))}
        onSave={(todo, form) => todoActions.update(todo, detailFormToUpdate(form))}
        onTakeOver={(todo) => todoActions.takeOver(todo, (created) => openTodo(created.id))}
        onToggle={todoActions.toggle}
        takingOver={todoActions.takingOver}
        todo={selectedTodo}
      />

      <HouseholdTaskDetailSheet
        loading={household.completing || household.removing}
        onClose={() => household.select(null)}
        onComplete={household.complete}
        onDelete={household.remove}
        onEdit={(task) => {
          household.select(null);
          navigation.navigate("Household", { editTaskId: task.id });
        }}
        task={household.selected}
      />
    </Screen>
  );
}
