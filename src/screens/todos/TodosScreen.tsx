import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronDown, Clock, List, ListTodo, Plus, Search, TextAlignStart, X } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { laneColor, LaneFilter, laneIcon, laneName, laneShortName, laneTextColor } from "../../components/todos/lanes";
import { CreateTodoSheet } from "../../components/todos/CreateTodoSheet";
import { SwipeableTodoRow } from "../../components/todos/SwipeableTodoRow";
import { TodoCalendar } from "../../components/todos/TodoCalendar";
import { TodoCheck } from "../../components/todos/TodoCheck";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { StateView } from "../../components/ui/StateView";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { Todo } from "../../types";
import { addDays, formatClock, formatDayLabel, formatShortDate, formatWeekday, startOfDay } from "../../utils/todoDates";

type GroupKey = "overdue" | "today" | "tomorrow" | "week" | "later" | "none";

type Group = {
  key: GroupKey;
  label: string;
  sub?: string;
  todos: Todo[];
};

const FILTERS: LaneFilter[] = ["ALL", "MAIN", "SIDE", "UNI_WORK"];

type ViewMode = "list" | "calendar";

const VIEWS: { Icon: typeof List; key: ViewMode; label: string }[] = [
  { Icon: List, key: "list", label: "Liste" },
  { Icon: CalendarDays, key: "calendar", label: "Kalender" }
];

function byStart(a: Todo, b: Todo) {
  return new Date(a.startAt ?? 0).getTime() - new Date(b.startAt ?? 0).getTime();
}

function timeRange(todo: Todo) {
  if (!todo.startAt) return "";
  const start = formatClock(todo.startAt);
  return todo.endAt ? `${start} – ${formatClock(todo.endAt)}` : start;
}

function whenLabel(todo: Todo, group: GroupKey) {
  if (!todo.startAt) return "";
  if (group === "overdue") return formatDayLabel(todo.startAt);
  if (group === "today" || group === "tomorrow") return timeRange(todo);
  if (group === "week") return `${formatWeekday(todo.startAt)}, ${formatClock(todo.startAt)}`;
  return `${formatShortDate(todo.startAt)}, ${formatClock(todo.startAt)}`;
}

function groupTodos(todos: Todo[], now: Date): Group[] {
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const dayAfter = addDays(today, 2);
  const nextMonday = addDays(today, ((8 - today.getDay()) % 7) || 7);

  const groups: Record<GroupKey, Todo[]> = { later: [], none: [], overdue: [], today: [], tomorrow: [], week: [] };
  for (const todo of todos) {
    if (!todo.startAt) {
      groups.none.push(todo);
      continue;
    }
    const start = new Date(todo.startAt);
    if (start < today) groups.overdue.push(todo);
    else if (start < tomorrow) groups.today.push(todo);
    else if (start < dayAfter) groups.tomorrow.push(todo);
    else if (start < nextMonday) groups.week.push(todo);
    else groups.later.push(todo);
  }

  const result: Group[] = [
    { key: "overdue", label: "Überfällig", todos: groups.overdue.sort(byStart) },
    { key: "today", label: "Heute", sub: formatDayLabel(today), todos: groups.today.sort(byStart) },
    { key: "tomorrow", label: "Morgen", sub: formatDayLabel(tomorrow), todos: groups.tomorrow.sort(byStart) },
    { key: "week", label: "Diese Woche", todos: groups.week.sort(byStart) },
    { key: "later", label: "Später", todos: groups.later.sort(byStart) },
    { key: "none", label: "Ohne Datum", todos: groups.none }
  ];
  return result.filter((group) => group.todos.length > 0);
}

export function TodosScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const mode = useThemeStore((state) => state.mode);
  const todos = useTodos();
  const actions = useTodoActions();
  const [lane, setLane] = useState<LaneFilter>("ALL");
  const [view, setView] = useState<ViewMode>("list");
  const [showAdd, setShowAdd] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const all = todos.data ?? [];
  const selectedTodo = all.find((todo) => todo.id === selectedId) ?? null;
  const open = useMemo(() => all.filter((todo) => todo.status === "OPEN"), [all]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return all.filter((todo) => {
      if (lane !== "ALL" && todo.priorityLane !== lane) return false;
      if (!needle) return true;
      return todo.title.toLowerCase().includes(needle) || (todo.description ?? "").toLowerCase().includes(needle);
    });
  }, [all, lane, query]);

  const now = new Date();
  const groups = groupTodos(
    visible.filter((todo) => todo.status === "OPEN"),
    now
  );
  const done = visible
    .filter((todo) => todo.status === "DONE")
    .sort((a, b) => new Date(b.completedAt ?? 0).getTime() - new Date(a.completedAt ?? 0).getTime());

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError) return <StateView message={todos.error.message} title="Todos konnten nicht geladen werden" type="error" />;

  const overdueCount = open.filter((todo) => todo.startAt && new Date(todo.startAt) < startOfDay(now)).length;
  const todayCount = open.filter((todo) => todo.startAt && startOfDay(todo.startAt).getTime() === startOfDay(now).getTime()).length;
  const summary = `${open.length} offen · ${todayCount} heute${overdueCount ? ` · ${overdueCount} überfällig` : ""}`;

  const renderRow = (todo: Todo, group: GroupKey, index: number) => {
    const color = laneColor(todo.priorityLane, colors);
    const when = whenLabel(todo, group);

    return (
      <View key={todo.id} style={index > 0 ? [styles.rowDivider, { borderTopColor: colors.border }] : null}>
        <SwipeableTodoRow
          onComplete={() => actions.toggle(todo)}
          onDelete={() => actions.confirmRemove(todo)}
          onTomorrow={group === "tomorrow" ? undefined : () => actions.moveToTomorrow(todo)}
        >
          <Pressable
            onPress={() => setSelectedId(todo.id)}
            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.input : colors.card }]}
          >
            <TodoCheck checked={false} color={color} onToggle={() => actions.toggle(todo)} />
            <View style={styles.rowBody}>
              <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
                {todo.title}
              </Text>
              <View style={styles.meta}>
                {when ? (
                  <View style={styles.metaItem}>
                    <Clock color={group === "overdue" ? colors.danger : colors.muted} size={12} strokeWidth={2.2} />
                    <Text style={[styles.metaText, { color: group === "overdue" ? colors.danger : colors.muted }]}>{when}</Text>
                  </View>
                ) : null}
                <View style={styles.metaItem}>
                  <View style={[styles.metaDot, { backgroundColor: color }]} />
                  <Text style={[styles.metaText, { color: laneTextColor(todo.priorityLane, colors, mode) }]}>{laneName(todo.priorityLane)}</Text>
                </View>
                {todo.description ? <TextAlignStart accessibilityLabel="Hat Notizen" color={colors.muted} size={13} strokeWidth={2.2} /> : null}
              </View>
            </View>
          </Pressable>
        </SwipeableTodoRow>
      </View>
    );
  };

  return (
    <Screen scroll={false}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Zurück"
            accessibilityRole="button"
            onPress={() => navigation?.goBack()}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <ArrowLeft color={colors.muted} size={18} />
          </Pressable>
          <View style={[styles.headerIcon, { backgroundColor: colors.primary }]}>
            <ListTodo color="#FFFFFF" size={18} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>Todos</Text>
            <Text numberOfLines={1} style={[styles.summary, { color: colors.muted }]}>
              {summary}
            </Text>
          </View>
          <View style={[styles.viewSwitch, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {VIEWS.map(({ Icon, key, label }) => {
              const active = view === key;
              return (
                <Pressable
                  accessibilityLabel={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  key={key}
                  onPress={() => setView(key)}
                  style={[styles.viewOption, active && { backgroundColor: colors.accentSoft }]}
                >
                  <Icon color={active ? colors.primary : colors.muted} size={17} strokeWidth={2.2} />
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityLabel={searchOpen ? "Suche schließen" : "Suchen"}
            accessibilityRole="button"
            onPress={() => {
              setSearchOpen((value) => !value);
              setQuery("");
            }}
            style={[
              styles.iconButton,
              { backgroundColor: searchOpen ? colors.primary : colors.card, borderColor: searchOpen ? colors.primary : colors.border }
            ]}
          >
            {searchOpen ? <X color="#FFFFFF" size={17} /> : <Search color={colors.muted} size={17} />}
          </Pressable>
        </View>

        {searchOpen ? (
          <View style={[styles.search, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Search color={colors.muted} size={16} />
            <TextInput
              accessibilityLabel="Todos durchsuchen"
              autoFocus
              onChangeText={setQuery}
              placeholder="Todos durchsuchen…"
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              style={[styles.searchInput, { color: colors.text }]}
              value={query}
            />
          </View>
        ) : null}

        <View style={styles.filters}>
          {FILTERS.map((key) => {
            const active = lane === key;
            const Icon = laneIcon(key);
            const count = open.filter((todo) => key === "ALL" || todo.priorityLane === key).length;
            const iconColor = key === "ALL" ? (active ? colors.card : colors.textSoft) : laneColor(key, colors);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={key}
                onPress={() => setLane(key)}
                style={[
                  styles.filter,
                  { backgroundColor: active ? colors.text : colors.card, borderColor: active ? colors.text : colors.border }
                ]}
              >
                <Icon color={iconColor} size={15} strokeWidth={2.2} />
                <Text style={[styles.filterText, { color: active ? colors.card : colors.textSoft }]}>{laneShortName(key)}</Text>
                <Text style={[styles.filterCount, { color: active ? colors.card : colors.textSoft }]}>{count}</Text>
              </Pressable>
            );
          })}
        </View>

        {view === "calendar" ? (
          <TodoCalendar
            creating={actions.creating}
            defaultLane={lane === "ALL" ? "MAIN" : lane}
            onCreate={actions.create}
            onDelete={(todo) => actions.confirmRemove(todo)}
            onMoveToTomorrow={actions.moveToTomorrow}
            onOpen={(todo) => setSelectedId(todo.id)}
            onToggle={actions.toggle}
            todos={visible}
          />
        ) : (
        <ScrollView contentContainerStyle={styles.listContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.list}>
          {groups.length === 0 ? (
            <View style={styles.empty}>
              <CheckCircle2 color={done.length ? colors.success : colors.muted} size={36} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {query ? "Nichts gefunden" : done.length ? "Alles erledigt!" : "Keine Todos"}
              </Text>
              {!query ? <Text style={[styles.emptySub, { color: colors.muted }]}>Tippe unten, um eins hinzuzufügen.</Text> : null}
            </View>
          ) : null}

          {groups.map((group) => (
            <View key={group.key} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={[styles.groupTitle, { color: group.key === "overdue" ? colors.danger : colors.text }]}>
                  {group.label}
                  {group.sub ? <Text style={[styles.groupSub, { color: colors.muted }]}>{`  ${group.sub}`}</Text> : null}
                </Text>
                <Text style={[styles.groupCount, { color: colors.muted }]}>{group.todos.length}</Text>
              </View>
              <View style={[styles.groupCard, { backgroundColor: colors.card }]}>
                {group.todos.map((todo, index) => renderRow(todo, group.key, index))}
              </View>
            </View>
          ))}

          {done.length ? (
            <View style={styles.group}>
              <Pressable accessibilityRole="button" onPress={() => setShowDone((value) => !value)} style={styles.doneHeader}>
                <Text style={[styles.groupTitle, { color: colors.muted }]}>
                  Erledigt <Text style={styles.groupSub}>{done.length}</Text>
                </Text>
                <View style={{ transform: [{ rotate: showDone ? "180deg" : "0deg" }] }}>
                  <ChevronDown color={colors.muted} size={18} />
                </View>
              </Pressable>
              {showDone ? (
                <View style={[styles.groupCard, { backgroundColor: colors.card }]}>
                  {done.map((todo, index) => (
                    <View key={todo.id} style={index > 0 ? [styles.rowDivider, { borderTopColor: colors.border }] : null}>
                      <SwipeableTodoRow onComplete={() => actions.toggle(todo)} onDelete={() => actions.confirmRemove(todo)} reopen>
                        <Pressable
                          onPress={() => setSelectedId(todo.id)}
                          style={({ pressed }) => [styles.doneRow, { backgroundColor: pressed ? colors.input : colors.card }]}
                        >
                          <TodoCheck checked color={laneColor(todo.priorityLane, colors)} onToggle={() => actions.toggle(todo)} />
                          <Text numberOfLines={1} style={[styles.doneTitle, { color: colors.muted }]}>
                            {todo.title}
                          </Text>
                        </Pressable>
                      </SwipeableTodoRow>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.bottomSpacer} />
        </ScrollView>
        )}

        <Pressable
          accessibilityLabel="Neues Todo"
          accessibilityRole="button"
          onPress={() => setShowAdd(true)}
          style={[styles.addBar, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={[styles.addBarText, { color: colors.muted }]}>Neues Todo…</Text>
          <View style={[styles.addButton, { backgroundColor: colors.primary }]}>
            <Plus color="#FFFFFF" size={22} strokeWidth={2.5} />
          </View>
        </Pressable>

        {showAdd ? (
          <CreateTodoSheet
            creating={actions.creating}
            defaultLane={lane === "ALL" ? "MAIN" : lane}
            onClose={() => setShowAdd(false)}
            onSubmit={(input) => actions.create(input, () => setShowAdd(false))}
          />
        ) : null}

        <TodoDetailSheet
          onClose={() => setSelectedId(null)}
          onDelete={(todo) => actions.confirmRemove(todo, () => setSelectedId(null))}
          onSave={(todo, form) => actions.update(todo, detailFormToUpdate(form))}
          onToggle={actions.toggle}
          todo={selectedTodo}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBar: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    bottom: -4,
    elevation: 8,
    flexDirection: "row",
    gap: 10,
    left: 0,
    paddingLeft: 18,
    paddingVertical: 6,
    paddingRight: 6,
    position: "absolute",
    right: 0,
    shadowColor: "#151724",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.14,
    shadowRadius: 32
  },
  addBarText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500"
  },
  addButton: {
    alignItems: "center",
    borderRadius: 16,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  bottomSpacer: {
    height: 110
  },
  doneHeader: {
    alignItems: "center",
    flexDirection: "row",
    height: 40,
    justifyContent: "space-between",
    paddingHorizontal: 4
  },
  doneRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 16
  },
  doneTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    textDecorationLine: "line-through"
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 56
  },
  emptySub: {
    fontSize: 14,
    fontWeight: "500"
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800"
  },
  filter: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 5,
    height: 40,
    justifyContent: "center"
  },
  filterCount: {
    fontSize: 12,
    fontWeight: "700",
    opacity: 0.65
  },
  filterText: {
    fontSize: 13,
    fontWeight: "700"
  },
  filters: {
    flexDirection: "row",
    gap: 8
  },
  group: {
    gap: 8,
    paddingTop: 14
  },
  groupCard: {
    borderRadius: 20,
    elevation: 1,
    overflow: "hidden",
    shadowColor: "#151724",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 2
  },
  groupCount: {
    fontSize: 13,
    fontWeight: "600"
  },
  groupHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4
  },
  groupSub: {
    fontSize: 13,
    fontWeight: "600"
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: "800"
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 2,
    paddingTop: 8
  },
  headerIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  headerText: {
    flex: 1,
    minWidth: 0
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  list: {
    flex: 1
  },
  listContent: {
    paddingTop: 2
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  metaDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600"
  },
  root: {
    flex: 1,
    gap: 14
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 16
  },
  rowBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
    paddingVertical: 10
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600"
  },
  search: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    height: 44,
    paddingHorizontal: 14
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 0
  },
  summary: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  },
  viewOption: {
    alignItems: "center",
    borderRadius: 9,
    height: 30,
    justifyContent: "center",
    width: 32
  },
  viewSwitch: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 2,
    height: 36,
    paddingHorizontal: 2
  }
});
