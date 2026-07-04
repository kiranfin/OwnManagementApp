import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Bus, Check, CheckCircle2, Cloud, Home, Pencil, RefreshCw } from "lucide-react-native";
import { householdApi } from "../../api/household.api";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { TodoDetailForm, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { Card } from "../../components/ui/Card";
import { StateView } from "../../components/ui/StateView";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { HouseholdTask, PriorityLane, Todo } from "../../types";

type Lane = "ALL" | PriorityLane;

const weather = {
  city: "Stuttgart",
  condition: "Leicht bewoelkt",
  high: 26,
  icon: "☁",
  low: 17,
  temp: 23
};

const departures = [
  { delayed: false, direction: "Hauptbahnhof", line: "U6", minutes: 4, type: "U" },
  { delayed: true, direction: "Universitaet", line: "S1", minutes: 8, type: "S" },
  { delayed: false, direction: "Vaihingen", line: "82", minutes: 12, type: "B" }
];

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function daysUntil(date: string | null) {
  if (!date) return null;
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}

function deadlineLabel(deadline: string | null) {
  const days = daysUntil(deadline);
  if (days === null) return null;
  if (days < 0) return `${Math.abs(days)}d ueberfaellig`;
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days <= 7) return `in ${days}d`;
  return new Date(deadline ?? "").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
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

function deadlineColor(deadline: string | null, fallback: string, colors: AppColors) {
  const days = daysUntil(deadline);
  if (days === null) return fallback;
  if (days < 0) return colors.danger;
  if (days <= 1) return colors.warning;
  return fallback;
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
  if (days < 0) return { color: colors.danger, done: false, label: `${Math.abs(days)}d ueberfaellig`, urgent: true };
  if (days === 0) return { color: colors.warning, done: false, label: "Heute faellig", urgent: true };
  if (days === 1) return { color: colors.warning, done: false, label: "Morgen", urgent: false };
  return { color: colors.muted, done: true, label: `in ${days} Tagen`, urgent: false };
}

function householdIcon(task: HouseholdTask) {
  const title = task.title.toLowerCase();
  if (title.includes("bad") || title.includes("wc")) return "🚿";
  if (title.includes("kueche") || title.includes("spuel") || title.includes("geschirr")) return "🍽";
  if (title.includes("waesch") || title.includes("wasch")) return "🧺";
  if (title.includes("muell") || title.includes("müll")) return "🗑";
  if (title.includes("staub") || title.includes("saug")) return "🧹";
  return "✨";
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
  const due = deadlineLabel(todo.deadline) ?? "Ohne Deadline";
  const dueColor = todo.deadline ? deadlineColor(todo.deadline, itemLaneColor, colors) : colors.muted;

  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [styles.todoRow, { opacity: done ? 0.38 : 1, backgroundColor: pressed ? `${colors.muted}12` : "transparent" }]}>
      <TodoCheck checked={done} color={itemLaneColor} disabled={disabled} onPress={onToggle} />
      <View style={styles.todoText}>
        <Text numberOfLines={1} style={[styles.todoTitle, { color: colors.text, textDecorationLine: done ? "line-through" : "none" }]}>
          {todo.title}
        </Text>
        {todo.description && !done ? (
          <Text numberOfLines={1} style={[styles.todoDescription, { color: colors.muted }]}>
            {todo.description}
          </Text>
        ) : null}
        <View style={styles.todoMetaRow}>
          <View style={[styles.metaPill, { backgroundColor: `${itemLaneColor}18` }]}>
            <Text style={[styles.metaPillText, { color: itemLaneColor }]}>{laneLabel(todo.priorityLane)}</Text>
          </View>
          <View style={[styles.metaPill, { backgroundColor: `${dueColor}18` }]}>
            <Text style={[styles.metaPillText, { color: dueColor }]}>{due}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function TodayScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const dashboard = useDashboardToday();
  const queryClient = useQueryClient();
  const [lane, setLane] = useState<Lane>("ALL");
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    queryClient.invalidateQueries({ queryKey: ["todos"] });
  };

  const householdTasks = useQuery({
    enabled: Boolean(token),
    queryFn: () => householdApi.list(token),
    queryKey: ["household"]
  });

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
        deadline: form.deadline.trim() || null,
        description: form.description.trim() || null,
        priorityLane: form.lane,
        title: form.title.trim()
      }),
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: refresh
  });

  const deleteTodoMutation = useMutation({
    mutationFn: (todo: Todo) => todosApi.remove(token, todo.id),
    onError: (error) => Alert.alert("Todo konnte nicht geloescht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      refresh();
      setSelectedTodo(null);
    }
  });

  const householdMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onSuccess: () => {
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
  const householdItems = sortHousehold(householdTasks.data?.length ? householdTasks.data : fallbackHousehold);
  const okHousehold = householdItems.filter((task) => householdStatus(task, colors).done).length;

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
            onPress={() => {
              queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
              queryClient.invalidateQueries({ queryKey: ["household"] });
            }}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <RefreshCw color={colors.muted} size={17} />
          </Pressable>
        </View>
      </View>

      <View style={styles.greetingBlock}>
        <Text style={[styles.dateText, { color: colors.muted }]}>{dateLabel}</Text>
      </View>

      <View style={styles.topGrid}>
        <Card style={styles.infoCard}>
          <Text style={styles.weatherGhost}>{weather.icon}</Text>
          <View style={styles.infoLabelRow}>
            <Cloud color={colors.muted} size={11} />
            <Text style={[styles.infoLabel, { color: colors.muted }]}>{weather.city}</Text>
          </View>
          <Text style={[styles.weatherTemp, { color: colors.text }]}>{weather.temp}°</Text>
          <Text style={[styles.smallMuted, { color: colors.muted }]}>{weather.condition}</Text>
          <View style={styles.weatherRange}>
            <Text style={[styles.rangeHigh, { color: colors.warning }]}>↑{weather.high}°</Text>
            <Text style={[styles.rangeLow, { color: colors.muted }]}>↓{weather.low}°</Text>
          </View>
        </Card>

        <Card style={styles.infoCard}>
          <View style={styles.infoLabelRow}>
            <Bus color={colors.muted} size={11} />
            <Text style={[styles.infoLabel, { color: colors.muted }]}>Naechste Abfahrten</Text>
          </View>
          <View style={styles.departureList}>
            {departures.map((departure) => {
              const color = departure.type === "S" ? colors.success : departure.type === "U" ? colors.primary : "#0EA5E9";
              return (
                <View key={`${departure.line}-${departure.minutes}`} style={styles.departureRow}>
                  <View style={[styles.lineBadge, { backgroundColor: color }]}>
                    <Text style={styles.lineBadgeText}>{departure.line}</Text>
                  </View>
                  <Text numberOfLines={1} style={[styles.departureDirection, { color: colors.muted }]}>
                    {departure.direction}
                  </Text>
                  <Text style={[styles.departureTime, { color: departure.delayed ? colors.warning : departure.minutes <= 4 ? colors.danger : colors.text }]}>
                    {departure.minutes}'
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>
      </View>

      <View>
        <SectionHeader action="Alle" colors={colors} onAction={() => navigation?.navigate("TodosList")} title="Todos" />
        <Card style={styles.laneCard}>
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
        </Card>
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

        <Card style={styles.householdCard}>
          {householdItems.length ? (
            householdItems.map((task, index) => {
              const status = householdStatus(task, colors);
              const isDisabled = status.done || householdMutation.isPending;
              const interval = recurrenceDays(task);

              return (
                <View key={task.id}>
                  {index > 0 ? <View style={[styles.householdDivider, { backgroundColor: colors.border }]} /> : null}
                  <View style={[styles.householdRow, { opacity: status.done ? 0.42 : 1 }]}>
                    <Text style={styles.householdEmoji}>{householdIcon(task)}</Text>
                    <View style={styles.householdText}>
                      <Text style={[styles.householdTitle, { color: colors.text, textDecorationLine: status.done ? "line-through" : "none" }]}>{task.title}</Text>
                      <Text style={[styles.householdMeta, { color: status.done ? colors.muted : status.color }]}>
                        {status.label} · alle {interval}d
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isDisabled}
                      onPress={() => householdMutation.mutate(task)}
                      style={[
                        styles.householdCheck,
                        {
                          backgroundColor: status.done ? colors.success : "transparent",
                          borderColor: status.done ? colors.success : status.urgent ? status.color : colors.border,
                          opacity: householdMutation.isPending && !status.done ? 0.5 : 1
                        }
                      ]}
                    >
                      {status.done ? <Check color="#FFFFFF" size={12} strokeWidth={3} /> : null}
                    </Pressable>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyLane}>
              <CheckCircle2 color={colors.success} size={16} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>Alles sauber geplant.</Text>
            </View>
          )}
        </Card>
      </View>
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
    fontWeight: "700"
  },
  departureList: {
    gap: 10,
    marginTop: 2
  },
  departureRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  departureTime: {
    fontSize: 12,
    fontWeight: "900"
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
  greetingBlock: {
    gap: 3
  },
  householdCard: {
    gap: 0,
    padding: 0
  },
  householdCheck: {
    alignItems: "center",
    borderRadius: 15,
    borderWidth: 2,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  householdDivider: {
    height: 1,
    marginHorizontal: 16
  },
  householdEmoji: {
    fontSize: 21,
    textAlign: "center",
    width: 28
  },
  householdHeaderRight: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14
  },
  householdMeta: {
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2
  },
  householdRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  householdText: {
    flex: 1
  },
  householdTitle: {
    fontSize: 14,
    fontWeight: "900"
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
  laneCard: {
    gap: 0,
    padding: 0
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
    paddingHorizontal: 12,
    paddingTop: 12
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
  metaPill: {
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: "900"
  },
  todoCheck: {
    alignItems: "center",
    borderRadius: 7,
    borderWidth: 2,
    height: 26,
    justifyContent: "center",
    marginTop: 2,
    width: 26
  },
  todoDescription: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2
  },
  todoList: {
    paddingBottom: 8,
    paddingHorizontal: 12,
    paddingTop: 10
  },
  todoMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8
  },
  todoRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    minHeight: 72,
    paddingVertical: 11
  },
  todoText: {
    flex: 1,
    minWidth: 0
  },
  todoTitle: {
    fontSize: 14,
    fontWeight: "900"
  },
  topGrid: {
    flexDirection: "row",
    gap: 12
  },
  weatherGhost: {
    fontSize: 48,
    opacity: 0.18,
    position: "absolute",
    right: -3,
    top: -6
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
