import { Fragment, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowDown, ArrowUp, Bus, CheckCircle2, Check, ChevronRight, MapPin, Pencil, RefreshCw, RotateCcw } from "../../components/ui/icons";
import { householdApi } from "../../api/household.api";
import { transitApi } from "../../api/transit.api";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { HouseholdTaskTile, householdDueState, sortHouseholdTasks } from "../../components/household/HouseholdTaskTile";
import { TodayBirthdayCard } from "../../components/birthdays/TodayBirthdayCard";
import { TodayCanteenCard } from "../../components/canteen/TodayCanteenCard";
import { TODAY_STORY_LIMIT, TodayNewsCard } from "../../components/news/TodayNewsCard";
import { TodayServerCard } from "../../components/server/TodayServerCard";
import { TodayWatchlistCard } from "../../components/watchlist/TodayWatchlistCard";
import { Screen } from "../../components/layout/Screen";
import { TodayTodosCard } from "../../components/todos/TodayTodosCard";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { Card } from "../../components/ui/Card";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useBirthdays } from "../../hooks/useBirthdays";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useServerAccess } from "../../hooks/useServer";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useAuthStore } from "../../store/auth.store";
import { HomeWidgetId, normalizeHomeWidgetOrder, useHomeLayoutStore } from "../../store/homeLayout.store";
import { useThemeColors } from "../../store/theme.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { AppColors } from "../../theme/colors";
import { radius, spacing, typography } from "../../theme/tokens";
import { HouseholdTask, TransitActiveConnection } from "../../types";
import { openNewsItem } from "../../utils/news";
import { getTransitLineColor } from "../../utils/transit";
import { formatPercent, formatTemperature, weatherIconForCode } from "../../utils/weather";

type Coordinates = {
  latitude: number;
  longitude: number;
};

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function daysUntil(date: string | null) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

function minutesUntil(value: string | null | undefined) {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, Math.round((timestamp - Date.now()) / 60_000));
}

function departureLabel(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `${minutes}'`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}'` : `${hours}h`;
}

function departureTimestamp(connection: TransitActiveConnection) {
  const value = connection.live?.realtimeDeparture ?? connection.live?.plannedDeparture ?? null;
  const timestamp = value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function formatStopName(value: string | null | undefined) {
  if (!value) return "-";

  return value
    .replace(/^[^,]+,\s*/, "")
    .replace(/\s+\([^)]*\)$/, "")
    .trim();
}

function normalizeDisplayLine(value: string) {
  return value.replace(/^S-Bahn\s+/i, "");
}

function TransitDepartureBadge({ color, line }: { color: string; line: string }) {
  return (
    <View style={[styles.transitLineBadge, { backgroundColor: color, borderRadius: line.startsWith("S") ? 999 : 6 }]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.transitLineBadgeText}>
        {normalizeDisplayLine(line)}
      </Text>
    </View>
  );
}

function TransitDeparturePreview({ colors, connection }: { colors: AppColors; connection: TransitActiveConnection }) {
  const live = connection.live;
  const line = live?.lineName ?? connection.name;
  const departureTime = live?.realtimeDeparture ?? live?.plannedDeparture ?? null;
  const lineColor = getTransitLineColor(live?.productName, live?.lineName, colors.muted);
  const urgent = (minutesUntil(departureTime) ?? 99) <= 4;
  const direction = live?.direction ? formatStopName(live.direction) : formatStopName(connection.destinationName);

  return (
    <View style={[styles.departureTile, { backgroundColor: colors.input }]}>
      <TransitDepartureBadge color={lineColor} line={line} />
      <View style={styles.departureBody}>
        <Text numberOfLines={1} style={[styles.departureName, { color: colors.text }]}>
          {connection.name}
        </Text>
        <Text numberOfLines={1} style={[styles.departureDirection, { color: colors.muted }]}>
          {direction}
        </Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.departureMinutes, { color: urgent ? colors.danger : colors.accentText }]}>
        {departureLabel(departureTime)}
      </Text>
    </View>
  );
}

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 5) return "Gute Nacht";
  if (hour < 11) return "Guten Morgen";
  if (hour < 18) return "Guten Tag";
  return "Guten Abend";
}

function recurrenceDays(task: HouseholdTask) {
  if (task.recurrenceType === "DAILY") return 1;
  if (task.recurrenceType === "MONTHLY") return 30;
  if (task.recurrenceType === "CUSTOM_INTERVAL") return task.interval ?? 7;
  return 7;
}

function householdStatus(task: HouseholdTask, colors: AppColors) {
  const days = daysUntil(task.nextDueAt);
  if (days === null) return { color: colors.muted, done: false, label: "Noch nicht geplant", urgent: false };
  if (days < 0) return { color: colors.danger, done: false, label: `${Math.abs(days)}d überfällig`, urgent: true };
  if (days === 0) return { color: colors.warning, done: false, label: "Heute fällig", urgent: true };
  if (days === 1) return { color: colors.warning, done: false, label: "Morgen", urgent: false };
  return { color: colors.muted, done: true, label: `in ${days} Tagen`, urgent: false };
}

function sortHousehold(tasks: HouseholdTask[]) {
  return [...tasks].sort((a, b) => {
    const aDays = daysUntil(a.nextDueAt);
    const bDays = daysUntil(b.nextDueAt);
    if (aDays === null) return 1;
    if (bDays === null) return -1;
    return aDays - bDays;
  });
}

function uniqueTasks(tasks: HouseholdTask[]) {
  return tasks.filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index);
}

const widgetLabels: Record<HomeWidgetId, string> = {
  birthdays: "Geburtstage",
  canteen: "Mensa",
  household: "Haushalt",
  news: "News",
  server: "Server",
  todos: "Todos",
  transit: "Abfahrten",
  watchlist: "Watchlist",
  weather: "Wetter"
};

/** Weather and transit are half width cards that share a row when they sit next to each other. */
const halfWidthWidgets: HomeWidgetId[] = ["weather", "transit"];

function EditFrame({
  canMoveDown,
  canMoveUp,
  children,
  colors,
  label,
  onMove
}: {
  canMoveDown: boolean;
  canMoveUp: boolean;
  children: ReactNode;
  colors: AppColors;
  label: string;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <View style={[styles.editFrame, { borderColor: colors.accent }]}>
      <View style={styles.editBar}>
        <Text numberOfLines={1} style={[styles.editLabel, { color: colors.accentText }]}>
          {label}
        </Text>
        <IconButton accessibilityLabel={`${label} nach oben`} disabled={!canMoveUp} icon={ArrowUp} onPress={() => onMove(-1)} />
        <IconButton accessibilityLabel={`${label} nach unten`} disabled={!canMoveDown} icon={ArrowDown} onPress={() => onMove(1)} />
      </View>
      <View pointerEvents="none" style={styles.editContent}>
        {children}
      </View>
    </View>
  );
}

export function TodayScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const dashboard = useDashboardToday();
  const todos = useTodos();
  const birthdays = useBirthdays();
  const todoActions = useTodoActions();
  const weatherForecast = useWeatherForecast(24);
  const savedWeatherLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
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
    const interval = setInterval(() => setMinuteTick((tick) => tick + 1), 30_000);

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
    const unsubscribe = navigation?.addListener?.("focus", () => {
      void readTransitLocation();
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] });
    });

    return unsubscribe;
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
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] }),
      queryClient.invalidateQueries({ queryKey: ["todos"] }),
      queryClient.invalidateQueries({ queryKey: ["household"] }),
      queryClient.invalidateQueries({ queryKey: ["birthdays"] }),
      queryClient.invalidateQueries({ queryKey: ["canteen"] }),
      queryClient.invalidateQueries({ queryKey: ["news"] }),
      queryClient.invalidateQueries({ queryKey: ["watchlist"] }),
      queryClient.invalidateQueries({ queryKey: ["server"] }),
      queryClient.invalidateQueries({ queryKey: ["weather"] }),
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] })
    ]);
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
  const dateLabel = now.toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });

  const data = dashboard.data;
  const fallbackTodos = useMemo(
    () => [...(data?.todos.main ?? []), ...(data?.todos.side ?? []), ...(data?.todos.uniWork ?? [])],
    [data]
  );
  const todoList = todos.data ?? fallbackTodos;
  const selectedTodo = todoList.find((todo) => todo.id === selectedTodoId) ?? null;
  const fallbackHousehold = data ? uniqueTasks([...data.household.overdue, ...data.household.dueToday]) : [];
  const householdItems = sortHouseholdTasks(householdTasks.data?.length ? householdTasks.data : fallbackHousehold);
  const householdPreviewItems = householdItems.slice(0, 3);
  const okHousehold = householdItems.filter((task) => householdDueState(task, colors).done).length;
  const currentWeather = weatherForecast.data?.current ?? null;
  const todayWeather = weatherForecast.data?.daily[0] ?? null;
  const WeatherIcon = weatherIconForCode(currentWeather?.weatherCode);
  const activeTransitPlace = transitOverview.data?.places.find((place) => place.id === transitOverview.data?.activePlaceId) ?? null;
  const transitPlaceLabel = activeTransitPlace ? activeTransitPlace.name : "Nächste Abfahrten";
  const transitDepartures = [...(activeTransitPlace?.connections ?? [])].sort((left, right) => departureTimestamp(left) - departureTimestamp(right)).slice(0, 2);
  const refreshing = dashboard.isFetching || weatherForecast.isFetching || householdTasks.isFetching || transitOverview.isFetching;

  const widgets: Record<HomeWidgetId, ReactNode> = {
    weather: (
      <Card onPress={() => navigation?.navigate("Weather")} style={styles.infoCard}>
        <View style={styles.infoLabelRow}>
          <MapPin color={colors.muted} size={13} />
          <Text numberOfLines={1} style={[styles.infoLabel, { color: colors.muted }]}>
            {savedWeatherLocation.name}
          </Text>
        </View>
        <View style={styles.weatherMain}>
          <Text style={[styles.weatherTemp, { color: colors.text }]}>{weatherForecast.isLoading ? "--°" : formatTemperature(currentWeather?.temperatureC)}</Text>
          <View style={[styles.weatherIcon, { backgroundColor: colors.accentSoft }]}>
            <WeatherIcon color={colors.accentText} size={24} />
          </View>
        </View>
        <Text numberOfLines={1} style={[styles.weatherLabel, { color: colors.textSoft }]}>
          {currentWeather?.weatherLabel ?? (weatherForecast.isError ? "Nicht verfügbar" : "Wird geladen")}
        </Text>
        <View style={styles.weatherRange}>
          <Text style={[styles.rangeText, { color: colors.warningText }]}>↑ {formatTemperature(todayWeather?.temperatureMaxC)}</Text>
          <Text style={[styles.rangeText, { color: colors.muted }]}>↓ {formatTemperature(todayWeather?.temperatureMinC)}</Text>
          <Text style={[styles.rangeText, { color: colors.muted }]}>{formatPercent(todayWeather?.precipitationProbabilityMaxPercent)}</Text>
        </View>
      </Card>
    ),
    transit: (
      <Card onPress={() => navigation?.navigate("Transit")} style={styles.infoCard}>
        <View style={styles.infoLabelRow}>
          <Bus color={colors.muted} size={13} />
          <Text numberOfLines={1} style={[styles.infoLabel, { color: colors.muted }]}>
            {transitPlaceLabel}
          </Text>
        </View>
        {transitDepartures.length ? (
          <View style={styles.departureList}>
            {transitDepartures.map((departure) => (
              <TransitDeparturePreview key={departure.id} colors={colors} connection={departure} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyDepartures}>
            <Text style={[styles.emptyDepartureText, { color: colors.muted }]}>
              {transitOverview.isLoading || !transitCoords ? "Standort wird gelesen" : "Kein Ort im Radius"}
            </Text>
          </View>
        )}
      </Card>
    ),
    todos: (
      <TodayTodosCard
        onDelete={(todo) => todoActions.confirmRemove(todo)}
        onOpen={(todo) => setSelectedTodoId(todo.id)}
        onShowAll={() => navigation?.navigate("TodosList")}
        onToggle={todoActions.toggle}
        onTomorrow={todoActions.moveToTomorrow}
        todos={todoList}
      />
    ),
    birthdays: (
      <TodayBirthdayCard birthdays={birthdays.data ?? []} onPress={() => navigation?.navigate("Birthdays")} />
    ),
    canteen: (
      <TodayCanteenCard onPress={() => navigation?.navigate("Canteen")} />
    ),
    news: (
      <TodayNewsCard
        onOpenItem={(item) => openNewsItem(navigation, item)}
        onOpenStory={(item) => navigation?.navigate("NewsStories", { feed: "top", limit: TODAY_STORY_LIMIT, startId: item.id })}
        onPress={() => navigation?.navigate("News")}
      />
    ),
    watchlist: <TodayWatchlistCard onPress={() => navigation?.navigate("Watchlist")} />,
    server: canSeeServer ? <TodayServerCard onPress={() => navigation?.navigate("Server")} /> : null,
    household: (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Haushalt</Text>
          <View style={styles.sectionHeaderRight}>
            <Text style={[styles.okText, { color: colors.muted }]}>
              {okHousehold} von {householdItems.length} ok
            </Text>
            <Pressable accessibilityRole="link" hitSlop={10} onPress={() => navigation?.navigate("Household")} style={styles.sectionAction}>
              <Text style={[styles.sectionActionText, { color: colors.accentText }]}>Alle</Text>
              <ChevronRight color={colors.accentText} size={16} />
            </Pressable>
          </View>
        </View>

        <View style={styles.householdGrid}>
          {householdPreviewItems.length ? (
            householdPreviewItems.map((task) => (
              <HouseholdTaskTile
                key={task.id}
                loading={householdMutation.isPending}
                onComplete={() => householdMutation.mutate(task)}
                onOpen={() => setSelectedHouseholdTask(task)}
                task={task}
              />
            ))
          ) : (
            <View style={[styles.emptyHouseholdTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <CheckCircle2 color={colors.success} size={16} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>Alles sauber geplant.</Text>
            </View>
          )}
        </View>
      </View>
    )
  };

  // Half width widgets (weather, transit) share a row when they sit next to each other. While editing, every widget gets its own row.
  const rows: HomeWidgetId[][] = [];
  for (const id of widgetOrder) {
    const previousRow = rows[rows.length - 1];
    const canShareRow = !editing && halfWidthWidgets.includes(id) && previousRow && previousRow.length < 2 && halfWidthWidgets.includes(previousRow[0]);
    if (canShareRow) previousRow.push(id);
    else rows.push([id]);
  }

  function renderRow(row: HomeWidgetId[]) {
    const first = row[0];
    const content = halfWidthWidgets.includes(first) ? (
      <View style={styles.topGrid}>
        {row.map((id) => (
          <Fragment key={id}>{widgets[id]}</Fragment>
        ))}
      </View>
    ) : (
      widgets[first]
    );

    if (!editing) return content;

    const index = widgetOrder.indexOf(first);
    return (
      <EditFrame
        canMoveDown={index < widgetOrder.length - 1}
        canMoveUp={index > 0}
        colors={colors}
        label={widgetLabels[first]}
        onMove={(direction) => moveWidget(first, direction, widgetOrder)}
      >
        {content}
      </EditFrame>
    );
  }

  if (dashboard.isLoading) {
    return <StateView title="Dashboard wird geladen" type="loading" />;
  }

  if (dashboard.isError) {
    return <StateView message={dashboard.error.message} title="Dashboard konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen>
      <ScreenHeader
        actions={
          <>
            <IconButton
              accessibilityLabel={editing ? "Bearbeiten beenden" : "Widgets anordnen"}
              active={editing}
              icon={editing ? Check : Pencil}
              onPress={() => setEditing((value) => !value)}
            />
            <IconButton accessibilityLabel="Aktualisieren" active={refreshing} icon={RefreshCw} onPress={() => void refresh()} />
          </>
        }
        subtitle={dateLabel}
        title={greeting(now)}
      />

      {editing ? (
        <View style={[styles.editHint, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.editHintText, { color: colors.accentText }]}>Mit den Pfeilen die Reihenfolge ändern.</Text>
          <Pressable accessibilityRole="button" hitSlop={10} onPress={resetWidgetOrder} style={styles.editReset}>
            <RotateCcw color={colors.accentText} size={14} />
            <Text style={[styles.editResetText, { color: colors.accentText }]}>Zurücksetzen</Text>
          </Pressable>
        </View>
      ) : null}

      {rows.map((row) => (
        <Fragment key={row.join("-")}>{renderRow(row)}</Fragment>
      ))}

      <TodoDetailSheet
        onClose={() => setSelectedTodoId(null)}
        onDelete={(todo) => todoActions.confirmRemove(todo, () => setSelectedTodoId(null))}
        onSave={(todo, form) => todoActions.update(todo, detailFormToUpdate(form))}
        onToggle={todoActions.toggle}
        todo={selectedTodo}
      />

      <HouseholdTaskDetailSheet
        loading={householdMutation.isPending || deleteHouseholdMutation.isPending}
        onClose={() => setSelectedHouseholdTask(null)}
        onComplete={(task) => householdMutation.mutate(task)}
        onDelete={(task) => deleteHouseholdMutation.mutate(task)}
        onEdit={(task) => {
          setSelectedHouseholdTask(null);
          navigation?.navigate("Household", { editTaskId: task.id });
        }}
        task={selectedHouseholdTask}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  departureBody: {
    flex: 1,
    gap: 1,
    minWidth: 0
  },
  departureDirection: {
    fontSize: 11,
    fontWeight: "500"
  },
  departureList: {
    gap: 6
  },
  departureMinutes: {
    flexShrink: 0,
    fontSize: 14,
    fontWeight: "700",
    minWidth: 34,
    textAlign: "right"
  },
  departureName: {
    fontSize: 12,
    fontWeight: "600"
  },
  departureTile: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6
  },
  editBar: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  editContent: {
    opacity: 0.6
  },
  editFrame: {
    borderRadius: radius.lg,
    borderStyle: "dashed",
    borderWidth: 1.5,
    gap: spacing.sm,
    padding: spacing.sm
  },
  editHint: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  editHintText: {
    ...typography.meta,
    flex: 1
  },
  editLabel: {
    ...typography.section,
    flex: 1,
    paddingLeft: spacing.xs
  },
  editReset: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  editResetText: {
    fontSize: 13,
    fontWeight: "600"
  },
  emptyDepartures: {
    flex: 1,
    justifyContent: "center",
    minHeight: 76
  },
  emptyDepartureText: {
    ...typography.meta
  },
  emptyHouseholdTile: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 92,
    padding: 14,
    width: "100%"
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "600"
  },
  householdGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  infoCard: {
    flex: 1,
    gap: 6,
    minHeight: 148,
    padding: 14
  },
  infoLabel: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600"
  },
  infoLabelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minHeight: 16
  },
  okText: {
    ...typography.meta
  },
  rangeText: {
    fontSize: 12,
    fontWeight: "600"
  },
  section: {
    gap: spacing.md
  },
  sectionAction: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2
  },
  sectionActionText: {
    fontSize: 14,
    fontWeight: "600"
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sectionHeaderRight: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  sectionTitle: {
    ...typography.section
  },
  topGrid: {
    flexDirection: "row",
    gap: spacing.md
  },
  transitLineBadge: {
    alignItems: "center",
    height: 20,
    justifyContent: "center",
    minWidth: 30,
    paddingHorizontal: 6
  },
  transitLineBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700"
  },
  weatherIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  weatherLabel: {
    ...typography.meta
  },
  weatherMain: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  weatherRange: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  weatherTemp: {
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -1,
    lineHeight: 40
  }
});
