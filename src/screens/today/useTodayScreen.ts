import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useBirthdays } from "../../hooks/useBirthdays";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { useLecturesRefresh } from "../../hooks/useLecturesSync";
import { useClockTick } from "../../hooks/useScreenTimers";
import { useStaleQueries } from "../../hooks/useStaleQueries";
import { useTodayHousehold } from "../../hooks/useTodayHousehold";
import { useTodayTransit } from "../../hooks/useTodayTransit";
import { useTodoActions } from "../../hooks/useTodoActions";
import { useTodos } from "../../hooks/useTodos";
import { useHomeLayoutStore } from "../../store/homeLayout.store";
import { birthdaysSoon } from "../../utils/birthdays";
import { normalizeHomeWidgetOrder } from "../../utils/homeLayout";

/** Navigation of the Heute stack. Typed loosely on purpose until the stack param lists are shared. */
export type TodayNavigation = {
  addListener(event: "focus", listener: () => void): () => void;
  navigate(route: string, params?: object): void;
};

const MINUTE_TICK_MS = 30_000;
/** Widgets drawn in the first commit. The rest mounts after the first interactions so the screen shows up quickly. */
const FIRST_WIDGET_COUNT = 4;
const REFRESH_KEYS = ["todos", "household", "birthdays", "canteen", "nutrition", "news", "watchlist", "server", "weather", "coc", "tischtennis", "uni", "lectures"];

/**
 * Everything Heute knows, apart from how it is laid out: the dashboard, the todos, birthdays and household, the order of
 * the widgets and the reorder mode. The phone and the Windows screen arrange it.
 */
export function useTodayScreen(navigation: TodayNavigation) {
  const queryClient = useQueryClient();
  const dashboard = useDashboardToday();
  const staleQueries = useStaleQueries();
  const todos = useTodos();
  const birthdays = useBirthdays();
  const todoActions = useTodoActions();
  const transit = useTodayTransit();
  const syncLectures = useLecturesRefresh();
  const household = useTodayHousehold(dashboard.data?.household);
  const layout = useHomeLayoutStore();
  // Steps need Health Connect and sleep the usage log (Android). Otherwise they are left out, also in reorder mode.
  const order = useMemo(
    () => normalizeHomeWidgetOrder(layout.order).filter((id) => (id !== "steps" && id !== "sleep") || Platform.OS === "android"),
    [layout.order]
  );
  const settled = useAfterTransition();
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
    // Study answers in its own time, the reading state updates when it does.
    syncLectures();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] }),
      queryClient.invalidateQueries({ queryKey: ["transit", "overview"] }),
      ...REFRESH_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
    ]);
  }, [queryClient, readLocation, syncLectures]);

  const data = dashboard.data;
  const fallbackTodos = useMemo(() => [...(data?.todos.main ?? []), ...(data?.todos.side ?? []), ...(data?.todos.uniWork ?? [])], [data]);
  const todoList = todos.data ?? fallbackTodos;
  const soonBirthdays = birthdaysSoon(birthdays.data ?? []);

  return {
    dashboard,
    editing,
    hasBirthday: soonBirthdays.today.length > 0 || soonBirthdays.tomorrow.length > 0,
    household,
    moveWidget: (id: (typeof order)[number], direction: -1 | 1) => layout.move(id, direction, order),
    order,
    /** The widgets to draw now, see `FIRST_WIDGET_COUNT`. */
    shownWidgets: settled ? order : order.slice(0, FIRST_WIDGET_COUNT),
    pinnedNotes: data?.notes.pinned ?? [],
    refresh,
    resetWidgets: layout.reset,
    selectedTodo: todoList.find((todo) => todo.id === selectedTodoId) ?? null,
    setSelectedTodoId,
    soonBirthdays,
    staleQueries,
    toggleEditing: () => setEditing((value) => !value),
    todoActions,
    todoList,
    transit
  };
}

export type TodayScreenState = ReturnType<typeof useTodayScreen>;
