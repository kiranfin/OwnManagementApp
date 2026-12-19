import { useMemo, useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { CreateTodoSheet } from "../../components/todos/CreateTodoSheet";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { laneIcon, LaneFilter, laneShortName, matchesLane } from "../../components/todos/lanes";
import { SwipeableTodoRow } from "../../components/todos/SwipeableTodoRow";
import { TodoCalendar } from "../../components/todos/TodoCalendar";
import { GroupKey, groupTodos } from "../../components/todos/todoGroups";
import { TodoListRow } from "../../components/todos/TodoListRow";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Fab } from "../../components/ui/Fab";
import { CheckCircle2, ChevronDown, Search, X } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SearchField } from "../../components/ui/SearchField";
import { Segmented } from "../../components/ui/Segmented";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useLinkAction } from "../../hooks/useLinkAction";
import { useTodos } from "../../hooks/useTodos";
import { Todo } from "../../types";
import { coversDay, isOverdue } from "../../utils/todoRange";
import { useRememberedState } from "../../hooks/useRememberedState";

const FILTERS: LaneFilter[] = ["ALL", "MAIN", "SIDE", "UNI_WORK"];

type ViewMode = "list" | "calendar";

const VIEW_OPTIONS = [
  { label: "Kalender", value: "calendar" as const },
  { label: "Liste", value: "list" as const }
];

function GroupTitle({ count, label, tone = "ink" }: { count: number; label: string; tone?: "danger" | "ink" | "muted" }) {
  return (
    <Text className="px-1 pt-2" tone={tone} variant="h6">
      {label} <Text tone="muted" variant="body">{count}</Text>
    </Text>
  );
}

type TodosScreenProps = {
  navigation?: { goBack(): void };
  /** `create` opens the create sheet right away, the widget's add button links here. */
  route?: { params?: { create?: boolean } };
};

/** Todos: list grouped by day or the month calendar, lane filter, search and a create button. */
export function TodosScreen({ navigation, route }: TodosScreenProps) {
  const todos = useTodos();
  const actions = useTodoActions();
  const [lane, setLane] = useRememberedState<LaneFilter>("todos.lane", "ALL");
  const [view, setView] = useRememberedState<ViewMode>("todos.view", "calendar");
  const [showAdd, setShowAdd] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const params = route?.params;

  useLinkAction(params?.create ? params : null, () => setShowAdd(true));

  const all = useMemo(() => todos.data ?? [], [todos.data]);
  const selectedTodo = all.find((todo) => todo.id === selectedId) ?? null;
  // Entries from the device calendar are shown in the list but are not counted as open todos.
  const open = useMemo(() => all.filter((todo) => todo.status === "OPEN" && !todo.source), [all]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return all.filter((todo) => {
      if (!matchesLane(todo, lane)) return false;
      if (!needle) return true;
      return todo.title.toLowerCase().includes(needle) || (todo.description ?? "").toLowerCase().includes(needle);
    });
  }, [all, lane, query]);

  const now = new Date();
  const groups = groupTodos(visible.filter((todo) => todo.status === "OPEN"), now);
  const done = visible
    .filter((todo) => todo.status === "DONE")
    .sort((a, b) => new Date(b.completedAt ?? 0).getTime() - new Date(a.completedAt ?? 0).getTime());

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError && !todos.data) return <StateView actionLabel="Erneut versuchen" message={todos.error.message} onAction={() => todos.refetch()} title="Todos konnten nicht geladen werden" type="error" />;

  const overdueCount = open.filter((todo) => isOverdue(todo, now)).length;
  const todayCount = open.filter((todo) => coversDay(todo, now)).length;
  const summary = `${open.length} offen, ${todayCount} heute${overdueCount ? `, ${overdueCount} überfällig` : ""}`;

  const renderRow = (todo: Todo, group: GroupKey) => (
    <SwipeableTodoRow
      disabled={Boolean(todo.source)}
      key={todo.id}
      onComplete={() => actions.toggle(todo)}
      onDelete={() => actions.removeTodo(todo)}
      onTomorrow={group === "tomorrow" ? undefined : () => actions.moveToTomorrow(todo)}
    >
      <TodoListRow group={group} onOpen={() => setSelectedId(todo.id)} onToggle={() => actions.toggle(todo)} todo={todo} />
    </SwipeableTodoRow>
  );

  const header = (
    <>
      <ScreenHeader
        actions={
          <IconButton
            accessibilityLabel={searchOpen ? "Suche schließen" : "Todos durchsuchen"}
            active={searchOpen}
            icon={searchOpen ? X : Search}
            onPress={() => {
              setSearchOpen((value) => !value);
              setQuery("");
            }}
          />
        }
        onBack={() => navigation?.goBack()}
        subtitle={summary}
        title="Todos"
      />
      <StaleNotice query={todos} />
    </>
  );

  const controls = (
    <>
      <Segmented onChange={setView} options={VIEW_OPTIONS} value={view} />
      {searchOpen ? <SearchField autoFocus onChangeText={setQuery} placeholder="Todos durchsuchen" value={query} /> : null}
      <ChipRow>
        {FILTERS.map((key) => {
          const count = open.filter((todo) => key === "ALL" || todo.priorityLane === key).length;
          return <Chip active={lane === key} count={count} icon={laneIcon(key)} key={key} label={laneShortName(key)} onPress={() => setLane(key)} />;
        })}
      </ChipRow>
    </>
  );

  if (view === "calendar") {
    return (
      <Screen scroll={false}>
        <View className="flex-1 gap-3">
          {header}
          {controls}
          <TodoCalendar
            defaultLane={lane === "ALL" ? "MAIN" : lane}
            detailOpen={selectedId !== null}
            onCreate={actions.create}
            onDelete={(todo) => actions.removeTodo(todo)}
            onMoveToTomorrow={actions.moveToTomorrow}
            onOpen={(todo) => setSelectedId(todo.id)}
            onToggle={actions.toggle}
            todos={visible}
          />
        </View>
        <TodoDetailSheet
          onClose={() => setSelectedId(null)}
          onDelete={(todo) => actions.removeTodo(todo, () => setSelectedId(null))}
          onSave={(todo, form) => actions.update(todo, detailFormToUpdate(form))}
          onTakeOver={(todo) => actions.takeOver(todo, (created) => setSelectedId(created.id))}
          onToggle={actions.toggle}
          takingOver={actions.takingOver}
          todo={selectedTodo}
        />
      </Screen>
    );
  }

  return (
    <View className="flex-1">
      <Screen fab onRefresh={() => todos.refetch()}>
        {header}
        {controls}

        {groups.length === 0 ? (
          <StateView
            icon={CheckCircle2}
            message={query ? "Probier einen anderen Suchbegriff." : "Tippe unten auf Todo, um eins hinzuzufügen."}
            title={query ? "Nichts gefunden" : done.length ? "Alles erledigt" : "Keine Todos"}
          />
        ) : null}

        {groups.map((group) => (
          <View className="gap-2" key={group.key}>
            <GroupTitle count={group.todos.length} label={group.label} tone={group.key === "overdue" ? "danger" : "ink"} />
            <ListGroup>{group.todos.map((todo) => renderRow(todo, group.key))}</ListGroup>
          </View>
        ))}

        {done.length ? (
          <View className="gap-2">
            <View className="flex-row items-center justify-between pr-1">
              <GroupTitle count={done.length} label="Erledigt" tone="muted" />
              <IconButton
                accessibilityLabel={showDone ? "Erledigte ausblenden" : "Erledigte anzeigen"}
                icon={ChevronDown}
                onPress={() => setShowDone((value) => !value)}
                tone="plain"
              />
            </View>
            {showDone ? (
              <ListGroup>
                {done.map((todo) => (
                  <SwipeableTodoRow key={todo.id} onComplete={() => actions.toggle(todo)} onDelete={() => actions.removeTodo(todo)} reopen>
                    <TodoListRow done onOpen={() => setSelectedId(todo.id)} onToggle={() => actions.toggle(todo)} todo={todo} />
                  </SwipeableTodoRow>
                ))}
              </ListGroup>
            ) : null}
          </View>
        ) : null}
      </Screen>

      <View className="absolute inset-x-4 bottom-4">
        <Fab label="Todo" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd ? (
        <CreateTodoSheet
          defaultLane={lane === "ALL" ? "MAIN" : lane}
          onClose={() => setShowAdd(false)}
          onSubmit={(input) => actions.create(input, () => setShowAdd(false))}
        />
      ) : null}

      <TodoDetailSheet
        onClose={() => setSelectedId(null)}
        onDelete={(todo) => actions.removeTodo(todo, () => setSelectedId(null))}
        onSave={(todo, form) => actions.update(todo, detailFormToUpdate(form))}
        onTakeOver={(todo) => actions.takeOver(todo, (created) => setSelectedId(created.id))}
        onToggle={actions.toggle}
        takingOver={actions.takingOver}
        todo={selectedTodo}
      />
    </View>
  );
}
