import { useMemo, useState } from "react";
import { LaneFilter, matchesLane } from "../../components/todos/lanes";
import { groupTodos } from "../../components/todos/todoGroups";
import { useLinkAction } from "../../hooks/useLinkAction";
import { useRememberedState } from "../../hooks/useRememberedState";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { PriorityLane } from "../../types";
import { coversDay, isOverdue } from "../../utils/todoRange";

export const LANE_FILTERS: LaneFilter[] = ["ALL", "MAIN", "SIDE", "UNI_WORK"];

export type TodosViewMode = "list" | "calendar";

/**
 * `create` opens the create sheet right away, the widget's add button links here. `day` ("YYYY-MM-DD") and `todoId` are
 * only read by the Windows app: its Heute opens a day or a todo in the side panel of this screen.
 */
export type TodosRouteParams = { create?: boolean; day?: string; todoId?: string };

/**
 * Everything the Todos screen knows, apart from how it is laid out: the todos with filter, search and selection, the groups
 * of the list and what the create sheet starts with. The phone and the Windows screen arrange it.
 */
export function useTodosScreen(params: TodosRouteParams | undefined) {
  const todos = useTodos();
  const actions = useTodoActions();
  const [lane, setLane] = useRememberedState<LaneFilter>("todos.lane", "ALL");
  const [view, setView] = useRememberedState<TodosViewMode>("todos.view", "calendar");
  const [showAdd, setShowAdd] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const overdueCount = open.filter((todo) => isOverdue(todo, now)).length;
  const todayCount = open.filter((todo) => coversDay(todo, now)).length;
  const summary = `${open.length} offen, ${todayCount} heute${overdueCount ? `, ${overdueCount} überfällig` : ""}`;
  const defaultLane: PriorityLane = lane === "ALL" ? "MAIN" : lane;

  return {
    actions,
    all,
    defaultLane,
    done,
    groups,
    lane,
    laneCount: (key: LaneFilter) => open.filter((todo) => key === "ALL" || todo.priorityLane === key).length,
    query,
    searchOpen,
    selectedId,
    selectedTodo,
    setLane,
    setQuery,
    setSelectedId,
    setShowAdd,
    setView,
    showAdd,
    showDone,
    summary,
    toggleDone: () => setShowDone((value) => !value),
    toggleSearch: () => {
      setSearchOpen((value) => !value);
      setQuery("");
    },
    todos,
    view,
    visible
  };
}

export type TodosScreenState = ReturnType<typeof useTodosScreen>;
