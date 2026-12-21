import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { todosApi } from "../api/todos.api";
import { calendarSyncSupported, fetchDeviceCalendarTodos } from "../calendar/deviceCalendar";
import { useAuthStore } from "../store/auth.store";
import { useCalendarSettingsStore } from "../store/calendar.store";
import { useTischtennisCalendar } from "./useTischtennisCalendar";

/**
 * The user's todos. While "Kalender in Todos" is on, read-only entries from the device calendar
 * (Todo.source === "samsung") are mixed in, and the Tischtennis matches of the teams chosen for the calendar
 * (Todo.source === "tischtennis"). They live in their own query, so the backend cache that
 * the optimistic todo updates patch is never touched by them. Entries that were taken over as real todos
 * (matching externalKey) are left out.
 */
export function useTodos() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const importEnabled = useCalendarSettingsStore((state) => state.importEnabled);
  const settingsReady = useCalendarSettingsStore((state) => state.hasHydrated);

  const todos = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => todosApi.list(token ?? ""),
    queryKey: ["todos", userId]
  });

  const deviceTodos = useQuery({
    enabled: Boolean(calendarSyncSupported && settingsReady && importEnabled && userId),
    queryFn: fetchDeviceCalendarTodos,
    queryKey: ["todos", "device", userId]
  });

  const matches = useTischtennisCalendar();

  const data = useMemo(() => {
    if (!todos.data) return todos.data;
    const device = importEnabled ? (deviceTodos.data ?? []) : [];
    if (!device.length && !matches.length) return todos.data;
    // Calendar entries that were already taken over as real todos are not shown a second time.
    const takenOver = new Set(todos.data.flatMap((todo) => (todo.externalKey ? [todo.externalKey] : [])));
    const remaining = device.filter((todo) => !todo.externalKey || !takenOver.has(todo.externalKey));
    return [...todos.data, ...remaining, ...matches];
  }, [deviceTodos.data, importEnabled, matches, todos.data]);

  return { ...todos, data };
}
