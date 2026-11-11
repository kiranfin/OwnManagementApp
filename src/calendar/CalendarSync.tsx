import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";
import { todosApi } from "../api/todos.api";
import { laneColor } from "../components/todos/lanes";
import { useAuthStore } from "../store/auth.store";
import { useCalendarSettingsStore } from "../store/calendar.store";
import { useThemeColors } from "../store/theme.store";
import { calendarSyncSupported, LaneColors, removeSyncedCalendars, syncTodosToCalendar } from "./deviceCalendar";

// Sync runs one after another so quick successive edits can never create duplicate events.
let queue: Promise<unknown> = Promise.resolve();
function enqueue(task: () => Promise<void>) {
  queue = queue.then(task, task).catch((error) => console.warn("Kalender-Sync fehlgeschlagen", error));
  return queue;
}

/** Mirrors the user's todos into per-lane device calendars while "Kalender-Sync" is enabled. */
export function CalendarSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const syncEnabled = useCalendarSettingsStore((state) => state.syncEnabled);
  const settingsReady = useCalendarSettingsStore((state) => state.hasHydrated);
  const importEnabled = useCalendarSettingsStore((state) => state.importEnabled);
  const queryClient = useQueryClient();
  const colors = useThemeColors();
  const active = Boolean(calendarSyncSupported && settingsReady && syncEnabled && token && userId);

  const todos = useQuery({
    enabled: active,
    queryFn: () => todosApi.list(token ?? ""),
    queryKey: ["todos", userId]
  });
  const refetch = todos.refetch;

  const laneColors: LaneColors = {
    MAIN: laneColor("MAIN", colors),
    SIDE: laneColor("SIDE", colors),
    UNI_WORK: laneColor("UNI_WORK", colors)
  };
  const colorKey = `${laneColors.MAIN}|${laneColors.SIDE}|${laneColors.UNI_WORK}`;

  // Pull fresh todos whenever the app comes back to the foreground.
  useEffect(() => {
    if (!active) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refetch();
    });
    return () => subscription.remove();
  }, [active, refetch]);

  // Re-read the device calendar when coming back from Samsung Calendar (import runs through useTodos).
  useEffect(() => {
    if (!calendarSyncSupported || !importEnabled) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") queryClient.invalidateQueries({ queryKey: ["todos", "device"] });
    });
    return () => subscription.remove();
  }, [importEnabled, queryClient]);

  useEffect(() => {
    if (!calendarSyncSupported || !settingsReady || syncEnabled) return;
    enqueue(removeSyncedCalendars);
  }, [settingsReady, syncEnabled]);

  useEffect(() => {
    if (!active || !todos.data) return;
    const data = todos.data;
    let cancelled = false;

    // Small debounce: optimistic updates fire several cache changes in a row.
    const timer = setTimeout(() => {
      enqueue(async () => {
        if (cancelled) return;
        await syncTodosToCalendar(data, laneColors);
      });
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // laneColors is derived from colorKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, colorKey, todos.data]);

  return null;
}
