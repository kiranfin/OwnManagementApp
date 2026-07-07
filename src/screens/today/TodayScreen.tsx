import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Bus, Check, CheckCircle2, Cloud, Home, Pencil, RefreshCw } from "lucide-react-native";
import { householdApi } from "../../api/household.api";
import { transitApi } from "../../api/transit.api";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { HouseholdTaskTile, householdDueState, sortHouseholdTasks } from "../../components/household/HouseholdTaskTile";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { TodoDetailForm, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { Card } from "../../components/ui/Card";
import { StateView } from "../../components/ui/StateView";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { AppColors } from "../../theme/colors";
import { HouseholdTask, PriorityLane, Todo, TransitActiveConnection } from "../../types";
import { getTransitLineColor } from "../../utils/transit";
import { formatPercent, formatTemperature, weatherIconForCode } from "../../utils/weather";

type Lane = "ALL" | PriorityLane;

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

function scheduleLabel(value: string | null) {
  const days = daysUntil(value);
  if (days === null) return null;
  if (days < 0) return `${Math.abs(days)}d überfällig`;
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days <= 7) return `in ${days}d`;
  return new Date(value ?? "").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

function formatClock(value: string) {
  return new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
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
    <View style={[styles.transitLineBadge, { backgroundColor: color, borderRadius: line.startsWith("S") ? 999 : 4 }]}>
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
  const icon = connection.icon?.trim() || "🚌";
  const direction = live?.direction ? formatStopName(live.direction) : formatStopName(connection.destinationName);

  return (
    <View style={[styles.departureTile, { backgroundColor: colors.input }]}>
      <View style={styles.departureTileHeader}>
        <Text style={styles.departureTileIcon}>{icon.slice(0, 2)}</Text>
        <Text numberOfLines={1} style={[styles.departureTileName, { color: colors.text }]}>
          {connection.name}
        </Text>
      </View>
      <View style={styles.departureTileMain}>
        <View style={styles.departureLineInfo}>
          <TransitDepartureBadge color={lineColor} line={line} />
          <Text numberOfLines={1} style={[styles.departureLineDirection, { color: colors.muted }]}>
            {direction}
          </Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.departureTileMinutes, { color: urgent ? colors.danger : colors.primary }]}>
          {departureLabel(departureTime)}
        </Text>
      </View>
    </View>
  );
}

function todoScheduleDate(todo: Todo) {
  return todo.startAt;
}

function todoScheduleLabel(todo: Todo) {
  if (!todo.startAt) return "Ohne Zeit";
  const startLabel = scheduleLabel(todo.startAt) ?? "";
  const startTime = formatClock(todo.startAt);
  if (!todo.endAt) return `${startLabel} ${startTime}`.trim();
  return `${startLabel} ${startTime}-${formatClock(todo.endAt)}`.trim();
}

function normalizeTime(value: string, fallback: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return fallback;
  const hours = Math.min(Number(match[1]), 23);
  const minutes = Math.min(Number(match[2] ?? "0"), 59);
  return `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
}

function localDateTimeWithOffset(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const timezoneOffset = -date.getTimezoneOffset();
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(timezoneOffset);
  const offsetHours = `${Math.floor(absoluteOffset / 60)}`.padStart(2, "0");
  const offsetMinutes = `${absoluteOffset % 60}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:00${sign}${offsetHours}:${offsetMinutes}`;
}

function dateTimeToIso(dateValue: string, timeValue: string, fallbackTime: string) {
  if (!dateValue.trim()) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return null;
  const [hours, minutes] = normalizeTime(timeValue, fallbackTime).split(":").map(Number);
  return localDateTimeWithOffset(new Date(year, month - 1, day, hours, minutes, 0, 0));
}

function laneLabel(lane: Lane) {
  if (lane === "ALL") return "Alle";
  if (lane === "MAIN") return "Haupt";
  if (lane === "SIDE") return "Side";
  return "Uni";
}

function laneColor(lane: Lane, colors: AppColors) {
  if (lane === "ALL") return colors.primary;
  if (lane === "MAIN") return colors.primary;
  if (lane === "SIDE") return colors.warning;
  return colors.success;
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

function SectionHeader({ action, onAction, title, colors }: { action?: string; colors: AppColors; onAction?: () => void; title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: colors.primary }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function TodoCheck({ checked, color, disabled, onPress }: { checked: boolean; color: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={(event) => {
        event.stopPropagation();
        onPress();
      }}
      style={[
        styles.todoCheck,
        {
          backgroundColor: checked ? color : "transparent",
          borderColor: color,
          opacity: disabled ? 0.5 : 1
        }
      ]}
    >
      {checked ? <Check color="#FFFFFF" size={12} strokeWidth={3} /> : null}
    </Pressable>
  );
}

function TodoRow({
  colors,
  disabled,
  onOpen,
  onToggle,
  todo
}: {
  colors: AppColors;
  disabled: boolean;
  onOpen: () => void;
  onToggle: () => void;
  todo: Todo;
}) {
  const done = todo.status === "DONE";
  const itemLaneColor = laneColor(todo.priorityLane, colors);
  const due = todoScheduleLabel(todo);

  return (
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => [
        styles.todoRow,
        {
          backgroundColor: pressed ? colors.input : colors.card,
          borderColor: colors.border,
          opacity: done ? 0.48 : 1
        }
      ]}
    >
      <TodoCheck checked={done} color={itemLaneColor} disabled={disabled} onPress={onToggle} />
      <View style={styles.todoBody}>
        <Text numberOfLines={1} style={[styles.todoTitle, { color: colors.text, textDecorationLine: done ? "line-through" : "none" }]}>
          {todo.title}
        </Text>
        {todo.description && !done ? (
          <Text numberOfLines={1} style={[styles.todoDescription, { color: colors.muted }]}>
            {todo.description}
          </Text>
        ) : null}
      </View>
      <View style={styles.todoSide}>
        <View style={[styles.laneTinyPill, { backgroundColor: `${itemLaneColor}18` }]}>
          <Text style={[styles.laneTinyText, { color: itemLaneColor }]}>{laneLabel(todo.priorityLane)}</Text>
        </View>
        <Text numberOfLines={1} style={[styles.scheduleText, { color: colors.muted }]}>
          {due}
        </Text>
      </View>
    </Pressable>
  );
}

export function TodayScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const dashboard = useDashboardToday();
  const weatherForecast = useWeatherForecast(24);
  const savedWeatherLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
  const queryClient = useQueryClient();
  const [lane, setLane] = useState<Lane>("ALL");
  const [selectedHouseholdTask, setSelectedHouseholdTask] = useState<HouseholdTask | null>(null);
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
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
      queryClient.invalidateQueries({ queryKey: ["weather"] }),
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] })
    ]);
  }, [queryClient, readTransitLocation]);

  const todoMutation = useMutation({
    mutationFn: (todo: Todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onError: (error) => Alert.alert("Todo konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler"),
    onMutate: (todo) => {
      const nextStatus = todo.status === "DONE" ? "OPEN" : "DONE";
      setSelectedTodo((current) =>
        current?.id === todo.id
          ? {
              ...current,
              completedAt: nextStatus === "DONE" ? new Date().toISOString() : null,
              status: nextStatus
            }
          : current
      );
    },
    onSuccess: () => {
      refresh();
    }
  });

  const updateTodoMutation = useMutation({
    mutationFn: ({ form, todo }: { form: TodoDetailForm; todo: Todo }) =>
      todosApi.update(token, todo.id, {
        description: form.description.trim() || null,
        endAt: dateTimeToIso(form.endDate, form.endTime, "10:00"),
        priorityLane: form.lane,
        startAt: dateTimeToIso(form.startDate, form.startTime, "09:00"),
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: refresh
  });

  const deleteTodoMutation = useMutation({
    mutationFn: (todo: Todo) => todosApi.remove(token, todo.id),
    onError: (error) => Alert.alert("Todo konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      refresh();
      setSelectedTodo(null);
    }
  });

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
  const lanes = useMemo(
    () => [
      {
        color: laneColor("ALL", colors),
        key: "ALL" as Lane,
        label: "Alle",
        todos: [...(data?.todos.main ?? []), ...(data?.todos.side ?? []), ...(data?.todos.uniWork ?? [])]
      },
      { color: laneColor("MAIN", colors), key: "MAIN" as Lane, label: "Haupt", todos: data?.todos.main ?? [] },
      { color: laneColor("SIDE", colors), key: "SIDE" as Lane, label: "Side", todos: data?.todos.side ?? [] },
      { color: laneColor("UNI_WORK", colors), key: "UNI_WORK" as Lane, label: "Uni", todos: data?.todos.uniWork ?? [] }
    ],
    [colors, data]
  );
  const activeLane = lanes.find((item) => item.key === lane) ?? lanes[0];
  const laneTodos = [...activeLane.todos].sort((a, b) => Number(a.status === "DONE") - Number(b.status === "DONE"));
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

  if (dashboard.isLoading) {
    return <StateView title="Dashboard wird geladen" type="loading" />;
  }

  if (dashboard.isError) {
    return <StateView message={dashboard.error.message} title="Dashboard konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen>
      <View style={styles.appHeader}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: colors.primary }]}>
            <Home color="#FFFFFF" size={18} />
          </View>
          <Text style={[styles.brandText, { color: colors.text }]}>Home</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pencil color={colors.muted} size={17} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => void refresh()}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <RefreshCw color={refreshing ? colors.primary : colors.muted} size={17} />
          </Pressable>
        </View>
      </View>

      <View style={styles.greetingBlock}>
        <Text style={[styles.dateText, { color: colors.muted }]}>{dateLabel}</Text>
      </View>

      <View style={styles.topGrid}>
        <Card onPress={() => navigation?.navigate("Weather")} style={styles.infoCard}>
          <View style={[styles.weatherGhost, { backgroundColor: `${colors.primary}14` }]}>
            <WeatherIcon color={colors.primary} size={36} />
          </View>
          <View style={styles.infoLabelRow}>
            <Cloud color={colors.muted} size={11} />
            <Text numberOfLines={1} style={[styles.infoLabel, { color: colors.muted }]}>
              {savedWeatherLocation.name}
            </Text>
          </View>
          <Text style={[styles.weatherTemp, { color: colors.text }]}>{weatherForecast.isLoading ? "--°" : formatTemperature(currentWeather?.temperatureC)}</Text>
          <Text numberOfLines={1} style={[styles.smallMuted, { color: colors.muted }]}>
            {currentWeather?.weatherLabel ?? (weatherForecast.isError ? "Nicht verfügbar" : "Wird geladen")}
          </Text>
          <View style={styles.weatherRange}>
            <Text style={[styles.rangeHigh, { color: colors.warning }]}>↑{formatTemperature(todayWeather?.temperatureMaxC)}</Text>
            <Text style={[styles.rangeLow, { color: colors.muted }]}>↓{formatTemperature(todayWeather?.temperatureMinC)}</Text>
            <Text style={[styles.rangeLow, { color: colors.muted }]}>{formatPercent(todayWeather?.precipitationProbabilityMaxPercent)}</Text>
          </View>
        </Card>

        <Card onPress={() => navigation?.navigate("Transit")} style={[styles.infoCard, styles.transitInfoCard]}>
          <View style={styles.infoLabelRow}>
            <Bus color={colors.muted} size={11} />
            <Text numberOfLines={1} style={[styles.infoLabel, { color: colors.muted }]}>
              {transitPlaceLabel}
            </Text>
          </View>
          <View style={styles.departureList}>
            {transitDepartures.length ? (
              <View style={styles.departureTileGrid}>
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
          </View>
        </Card>
      </View>

      <View>
        <SectionHeader action="Alle" colors={colors} onAction={() => navigation?.navigate("TodosList")} title="Todos" />
        <View style={styles.todayTodoPanel}>
          <View style={styles.lanePicker}>
            {lanes.map((item) => {
              const openCount = item.todos.filter((todo) => todo.status !== "DONE").length;
              const active = item.key === lane;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setLane(item.key)}
                  style={[styles.laneChip, { backgroundColor: active ? item.color : colors.input }]}
                >
                  <Text style={[styles.laneChipText, { color: active ? "#FFFFFF" : colors.muted }]}>{item.label}</Text>
                  {openCount > 0 ? (
                    <View style={[styles.countBubble, { backgroundColor: active ? "rgba(255,255,255,0.28)" : colors.muted }]}>
                      <Text style={[styles.countBubbleText, { color: active ? "#FFFFFF" : colors.card }]}>{openCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.todoList}>
            {laneTodos.length ? (
              laneTodos.map((todo, index) => (
                <View key={todo.id}>
                  {index > 0 ? <View style={[styles.itemDivider, { backgroundColor: colors.border }]} /> : null}
                  <TodoRow
                    colors={colors}
                    disabled={todoMutation.isPending}
                    onOpen={() => setSelectedTodo(todo)}
                    onToggle={() => todoMutation.mutate(todo)}
                    todo={todo}
                  />
                </View>
              ))
            ) : (
              <View style={styles.emptyLane}>
                <CheckCircle2 color={colors.success} size={16} />
                <Text style={[styles.emptyText, { color: colors.muted }]}>Alle erledigt!</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <TodoDetailSheet
        onClose={() => setSelectedTodo(null)}
        onDelete={(todo) => deleteTodoMutation.mutate(todo)}
        onSave={(todo, form) => updateTodoMutation.mutate({ form, todo })}
        onToggle={(todo) => todoMutation.mutate(todo)}
        todo={selectedTodo}
      />

      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>Haushalt</Text>
          <View style={styles.householdHeaderRight}>
            <Text style={[styles.okText, { color: colors.muted }]}>
              {okHousehold}/{householdItems.length} ok
            </Text>
            <Pressable onPress={() => navigation?.navigate("Household")}>
              <Text style={[styles.sectionAction, { color: colors.primary }]}>Alle</Text>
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
  appHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    paddingTop: 8
  },
  brand: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  brandIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  brandText: {
    fontSize: 30,
    fontWeight: "900"
  },
  countBubble: {
    alignItems: "center",
    borderRadius: 8,
    height: 16,
    justifyContent: "center",
    minWidth: 16,
    paddingHorizontal: 4
  },
  countBubbleText: {
    fontSize: 10,
    fontWeight: "900"
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600"
  },
  departureDirection: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800"
  },
  departureBody: {
    flex: 1,
    gap: 1,
    minWidth: 0
  },
  departureClock: {
    fontSize: 10,
    fontWeight: "800"
  },
  departureTileGrid: {
    gap: 5
  },
  departureTile: {
    borderRadius: 12,
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 7,
    paddingVertical: 5
  },
  departureTileHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  departureTileIcon: {
    fontSize: 12,
    lineHeight: 15
  },
  departureTileMain: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    justifyContent: "space-between"
  },
  departureLineDirection: {
    flex: 1,
    fontSize: 10,
    fontWeight: "800",
    minWidth: 0
  },
  departureLineInfo: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 6,
    minWidth: 0
  },
  departureTileMinutes: {
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "900",
    lineHeight: 15,
    minWidth: 38,
    textAlign: "right"
  },
  departureTileName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "900",
    minWidth: 0
  },
  departureList: {
    gap: 8,
    marginTop: 2
  },
  departureRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    minHeight: 30
  },
  departureTime: {
    fontSize: 14,
    fontWeight: "900"
  },
  departureTimeBlock: {
    alignItems: "flex-end",
    gap: 1,
    minWidth: 58,
    width: 62
  },
  emptyDepartures: {
    justifyContent: "center",
    minHeight: 76
  },
  emptyDepartureText: {
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18
  },
  emptyLane: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 62
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "800"
  },
  emptyHouseholdTile: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 92,
    padding: 14,
    width: "100%"
  },
  greetingBlock: {
    gap: 3
  },
  householdHeaderRight: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14
  },
  householdGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  headerActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  infoCard: {
    flex: 1,
    minHeight: 136,
    overflow: "hidden",
    padding: 14
  },
  infoLabel: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  infoLabelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minHeight: 16
  },
  itemDivider: {
    height: 1,
    marginLeft: 42
  },
  laneChip: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12
  },
  laneChipText: {
    fontSize: 12,
    fontWeight: "900"
  },
  lanePicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 0
  },
  lineBadge: {
    alignItems: "center",
    borderRadius: 5,
    height: 20,
    justifyContent: "center",
    width: 34
  },
  lineBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900"
  },
  transitLineBadge: {
    alignItems: "center",
    height: 15,
    justifyContent: "center",
    minWidth: 23,
    paddingHorizontal: 4
  },
  transitLineBadgeText: {
    color: "#FFFFFF",
    fontSize: 7,
    fontWeight: "900",
    lineHeight: 10
  },
  okText: {
    fontSize: 12,
    fontWeight: "800"
  },
  rangeHigh: {
    fontSize: 12,
    fontWeight: "900"
  },
  rangeLow: {
    fontSize: 12,
    fontWeight: "900"
  },
  sectionAction: {
    fontSize: 14,
    fontWeight: "900"
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase"
  },
  smallMuted: {
    fontSize: 12,
    fontWeight: "700"
  },
  scheduleText: {
    fontSize: 12,
    fontWeight: "900"
  },
  laneTinyPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  laneTinyText: {
    fontSize: 10,
    fontWeight: "900"
  },
  todoCheck: {
    alignItems: "center",
    borderRadius: 7,
    borderWidth: 2,
    height: 26,
    justifyContent: "center",
    marginTop: 0,
    width: 26
  },
  todoBody: {
    flex: 1,
    minWidth: 0
  },
  todoDescription: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3
  },
  todoList: {
    paddingBottom: 8,
    paddingTop: 10
  },
  todoRow: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  todoSide: {
    alignItems: "flex-end",
    gap: 5
  },
  todoTitle: {
    fontSize: 14,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 20
  },
  todayTodoPanel: {
    gap: 0
  },
  topGrid: {
    flexDirection: "row",
    gap: 12
  },
  transitInfoCard: {
    minHeight: 116,
    paddingVertical: 10
  },
  weatherGhost: {
    alignItems: "center",
    borderRadius: 24,
    height: 56,
    justifyContent: "center",
    opacity: 0.72,
    position: "absolute",
    right: 16,
    top: 32,
    width: 56
  },
  weatherRange: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2
  },
  weatherTemp: {
    fontSize: 38,
    fontWeight: "900",
    lineHeight: 42
  }
});
