import { Fragment, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Alert, Pressable, View } from "react-native";
import { ArrowUpDown, Check, RefreshCw, RotateCcw } from "../../components/ui/icons";
import { householdApi } from "../../api/household.api";
import { transitApi } from "../../api/transit.api";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { sortHouseholdTasks } from "../../components/household/householdTask";
import { TodayHouseholdCard } from "../../components/household/TodayHouseholdCard";
import { TodayNotesCard } from "../../components/notes/TodayNotesCard";
import { TodayBirthdayCard } from "../../components/birthdays/TodayBirthdayCard";
import { TodayCanteenCard } from "../../components/canteen/TodayCanteenCard";
import { TodayWeatherCard } from "../../components/weather/TodayWeatherCard";
import { TODAY_STORY_LIMIT, TodayNewsCard } from "../../components/news/TodayNewsCard";
import { TodayServerCard } from "../../components/server/TodayServerCard";
import { TodayWatchlistCard } from "../../components/watchlist/TodayWatchlistCard";
import { Screen } from "../../components/layout/Screen";
import { TodayTodosCard } from "../../components/todos/TodayTodosCard";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { WidgetEditFrame } from "../../components/today/WidgetEditFrame";
import { TodayTransitCard } from "../../components/transit/TodayTransitCard";
import { DayHeader } from "../../components/ui/DayHeader";
import { IconButton } from "../../components/ui/IconButton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useBirthdays } from "../../hooks/useBirthdays";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useServerAccess } from "../../hooks/useServer";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useAuthStore } from "../../store/auth.store";
import { HomeWidgetId, normalizeHomeWidgetOrder, useHomeLayoutStore } from "../../store/homeLayout.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdTask, TransitActiveConnection } from "../../types";
import { openNewsItem } from "../../utils/news";

type Coordinates = {
  latitude: number;
  longitude: number;
};

/** Navigation of the Heute stack. Typed loosely on purpose until the stack param lists are shared. */
type TodayNavigation = {
  addListener(event: "focus", listener: () => void): () => void;
  navigate(route: string, params?: object): void;
};

const MINUTE_TICK_MS = 30_000;
const TRANSIT_PREVIEW_COUNT = 2;
const HOUSEHOLD_PREVIEW_COUNT = 3;

function departureTimestamp(connection: TransitActiveConnection) {
  const value = connection.live?.realtimeDeparture ?? connection.live?.plannedDeparture ?? null;
  const timestamp = value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 5) return "Gute Nacht";
  if (hour < 11) return "Guten Morgen";
  if (hour < 18) return "Guten Tag";
  return "Guten Abend";
}

function uniqueTasks(tasks: HouseholdTask[]) {
  return tasks.filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index);
}

const widgetLabels: Record<HomeWidgetId, string> = {
  birthdays: "Geburtstage",
  canteen: "Mensa",
  household: "Haushalt",
  news: "News",
  notes: "Notizen",
  server: "Server",
  todos: "Todos",
  transit: "Abfahrten",
  watchlist: "Watchlist",
  weather: "Wetter"
};

export function TodayScreen({ navigation }: { navigation: TodayNavigation }) {
  const tokens = useTokens();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const userName = useAuthStore((state) => state.user?.displayName);
  const dashboard = useDashboardToday();
  const todos = useTodos();
  const birthdays = useBirthdays();
  const todoActions = useTodoActions();
  const weatherForecast = useWeatherForecast(24);
  const queryClient = useQueryClient();
  const storedOrder = useHomeLayoutStore((state) => state.order);
  const moveWidget = useHomeLayoutStore((state) => state.move);
  const resetWidgetOrder = useHomeLayoutStore((state) => state.reset);
  const serverAccess = useServerAccess();
  const canSeeServer = serverAccess.data?.allowed === true;
  // The server widget is owner only. For everyone else it is left out, also in edit mode.
  const widgetOrder = useMemo(
    () => normalizeHomeWidgetOrder(storedOrder).filter((id) => id !== "server" || canSeeServer),
    [canSeeServer, storedOrder]
  );
  const [editing, setEditing] = useState(false);
  const [selectedHouseholdTask, setSelectedHouseholdTask] = useState<HouseholdTask | null>(null);
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(null);
  const [transitCoords, setTransitCoords] = useState<Coordinates | null>(null);
  const [, setMinuteTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setMinuteTick((tick) => tick + 1), MINUTE_TICK_MS);

    return () => clearInterval(interval);
  }, []);

  const readTransitLocation = useCallback(async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") return null;
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const nextCoords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    setTransitCoords(nextCoords);
    return nextCoords;
  }, []);

  useEffect(() => {
    void readTransitLocation();
  }, [readTransitLocation]);

  useEffect(() => {
    return navigation.addListener("focus", () => {
      void readTransitLocation();
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] });
    });
  }, [navigation, queryClient, readTransitLocation]);

  const householdTasks = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId]
  });

  const transitOverview = useQuery({
    enabled: Boolean(token && userId && transitCoords),
    queryFn: () => transitApi.overview(token, transitCoords ?? undefined),
    queryKey: ["transit", "overview", "today", userId, transitCoords?.latitude, transitCoords?.longitude],
    refetchInterval: 45_000
  });

  const refresh = useCallback(async () => {
    await readTransitLocation();
    await Promise.all(
      ["dashboard", "todos", "household", "birthdays", "canteen", "news", "watchlist", "server", "weather"].map((key) =>
        queryClient.invalidateQueries({ queryKey: key === "dashboard" ? ["dashboard", "today"] : [key] })
      )
    );
    await queryClient.invalidateQueries({ queryKey: ["transit", "overview"] });
  }, [queryClient, readTransitLocation]);

  const householdMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (updatedTask) => {
      setSelectedHouseholdTask((current) => (current?.id === updatedTask.id ? updatedTask : current));
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      queryClient.invalidateQueries({ queryKey: ["household"] });
    }
  });

  const deleteHouseholdMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.remove(token, task.id),
    onError: (error) => Alert.alert("Aufgabe konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setSelectedHouseholdTask(null);
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      queryClient.invalidateQueries({ queryKey: ["household"] });
    }
  });

  const now = new Date();
  const data = dashboard.data;
  const fallbackTodos = useMemo(
    () => [...(data?.todos.main ?? []), ...(data?.todos.side ?? []), ...(data?.todos.uniWork ?? [])],
    [data]
  );
  const todoList = todos.data ?? fallbackTodos;
  const selectedTodo = todoList.find((todo) => todo.id === selectedTodoId) ?? null;
  const fallbackHousehold = data ? uniqueTasks([...data.household.overdue, ...data.household.dueToday]) : [];
  const householdItems = sortHouseholdTasks(householdTasks.data?.length ? householdTasks.data : fallbackHousehold);
  const activeTransitPlace = transitOverview.data?.places.find((place) => place.id === transitOverview.data?.activePlaceId) ?? null;
  const transitDepartures = [...(activeTransitPlace?.connections ?? [])]
    .sort((left, right) => departureTimestamp(left) - departureTimestamp(right))
    .slice(0, TRANSIT_PREVIEW_COUNT);
  const refreshing = dashboard.isFetching || weatherForecast.isFetching || householdTasks.isFetching || transitOverview.isFetching;

  const widgets: Record<HomeWidgetId, ReactNode> = {
    weather: <TodayWeatherCard onPress={() => navigation.navigate("Weather")} />,
    transit: (
      <TodayTransitCard
        departures={transitDepartures}
        emptyText={transitOverview.isLoading || !transitCoords ? "Standort wird gelesen" : "Kein Ort im Radius"}
        onPress={() => navigation.navigate("Transit")}
        placeName={activeTransitPlace?.name ?? null}
      />
    ),
    todos: (
      <TodayTodosCard
        onDelete={(todo) => todoActions.confirmRemove(todo)}
        onOpen={(todo) => setSelectedTodoId(todo.id)}
        onShowAll={() => navigation.navigate("TodosList")}
        onToggle={todoActions.toggle}
        onTomorrow={todoActions.moveToTomorrow}
        todos={todoList}
      />
    ),
    birthdays: <TodayBirthdayCard birthdays={birthdays.data ?? []} onPress={() => navigation.navigate("Birthdays")} />,
    canteen: <TodayCanteenCard onPress={() => navigation.navigate("Canteen")} />,
    news: (
      <TodayNewsCard
        onOpenItem={(item) => openNewsItem(navigation, item)}
        onOpenStory={(item) => navigation.navigate("NewsStories", { feed: "top", limit: TODAY_STORY_LIMIT, startId: item.id })}
        onPress={() => navigation.navigate("News")}
      />
    ),
    watchlist: <TodayWatchlistCard onPress={() => navigation.navigate("Watchlist")} />,
    server: canSeeServer ? <TodayServerCard onPress={() => navigation.navigate("Server")} /> : null,
    notes: <TodayNotesCard notes={data?.notes.pinned ?? []} onOpen={(note) => navigation.navigate("NoteDetail", { noteId: note.id })} onShowAll={() => navigation.navigate("NotesList")} />,
    household: (
      <TodayHouseholdCard
        loading={householdMutation.isPending}
        onComplete={(task) => householdMutation.mutate(task)}
        onOpen={setSelectedHouseholdTask}
        onShowAll={() => navigation.navigate("Household")}
        tasks={householdItems.slice(0, HOUSEHOLD_PREVIEW_COUNT)}
      />
    )
  };

  if (dashboard.isLoading) {
    return <StateView title="Dashboard wird geladen" type="loading" />;
  }

  if (dashboard.isError) {
    return <StateView actionLabel="Erneut versuchen" message={dashboard.error.message} onAction={() => void dashboard.refetch()} title="Dashboard konnte nicht geladen werden" type="error" />;
  }

  const openTodoCount = todoList.filter((todo) => !todo.completedAt).length;
  const summary = `${greeting(now)}${userName ? `, ${userName}` : ""}`;

  return (
    <Screen>
      <DayHeader
        action={
          <View className="flex-row items-center gap-1">
            <IconButton
              accessibilityLabel={editing ? "Bearbeiten beenden" : "Widgets anordnen"}
              active={editing}
              icon={editing ? Check : ArrowUpDown}
              onPress={() => setEditing((value) => !value)}
            />
            <IconButton accessibilityLabel="Aktualisieren" active={refreshing} icon={RefreshCw} onPress={() => void refresh()} />
          </View>
        }
        date={now}
        summary={openTodoCount > 0 ? `${summary}. ${openTodoCount} Todos offen.` : summary}
      />

      {editing ? (
        <View className="flex-row items-center justify-between gap-3 rounded-md bg-accent-soft px-4 py-2.5">
          <Text className="flex-1" tone="accent" variant="bodyS">
            Mit den Pfeilen die Reihenfolge ändern.
          </Text>
          <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1" hitSlop={10} onPress={resetWidgetOrder}>
            <RotateCcw color={tokens.accentText} size={14} />
            <Text tone="accent" variant="labelS">
              Zurücksetzen
            </Text>
          </Pressable>
        </View>
      ) : null}

      {widgetOrder.map((id, index) => (
        <Fragment key={id}>
          {editing ? (
            <WidgetEditFrame
              canMoveDown={index < widgetOrder.length - 1}
              canMoveUp={index > 0}
              label={widgetLabels[id]}
              onMove={(direction) => moveWidget(id, direction, widgetOrder)}
            >
              {widgets[id]}
            </WidgetEditFrame>
          ) : (
            widgets[id]
          )}
        </Fragment>
      ))}

      <TodoDetailSheet
        onClose={() => setSelectedTodoId(null)}
        onDelete={(todo) => todoActions.confirmRemove(todo, () => setSelectedTodoId(null))}
        onSave={(todo, form) => todoActions.update(todo, detailFormToUpdate(form))}
        onTakeOver={(todo) => todoActions.takeOver(todo, (created) => setSelectedTodoId(created.id))}
        onToggle={todoActions.toggle}
        takingOver={todoActions.takingOver}
        todo={selectedTodo}
      />

      <HouseholdTaskDetailSheet
        loading={householdMutation.isPending || deleteHouseholdMutation.isPending}
        onClose={() => setSelectedHouseholdTask(null)}
        onComplete={(task) => householdMutation.mutate(task)}
        onDelete={(task) => deleteHouseholdMutation.mutate(task)}
        onEdit={(task) => {
          setSelectedHouseholdTask(null);
          navigation.navigate("Household", { editTaskId: task.id });
        }}
        task={selectedHouseholdTask}
      />
    </Screen>
  );
}
