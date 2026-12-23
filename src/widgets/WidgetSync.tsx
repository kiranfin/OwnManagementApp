import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { queryClient } from "../offline/queryClient";
import { useAuthStore } from "../store/auth.store";
import { useThemeStore } from "../store/theme.store";
import { useTischtennisStore } from "../store/tischtennis.store";
import { WidgetName, widgetsForQueryRoot } from "./registry";
import { updateAllWidgets, updateWidgets } from "./updates";

/** A burst of cache updates (a refresh touches many queries) becomes one redraw. */
const DEBOUNCE_MS = 2000;

/** Redraws the widgets from the cache whenever data they show changes in the app. Android only. */
function useCacheSync() {
  useEffect(() => {
    const pending = new Set<WidgetName>();
    /** Data each query had at its last load. Structural sharing keeps the same object when nothing changed. */
    const seen = new WeakMap<object, unknown>();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      // Only a finished load changes data. "fetch", "invalidate" and the like fire for every request and would redraw for nothing.
      if (event.type !== "updated" || event.action.type !== "success") return;
      const data: unknown = event.query.state.data;
      if (seen.get(event.query) === data) return;
      seen.set(event.query, data);
      widgetsForQueryRoot(event.query.queryKey[0]).forEach((name) => pending.add(name));
      if (!pending.size || timer) return;
      timer = setTimeout(() => {
        timer = null;
        const names = [...pending];
        pending.clear();
        void updateWidgets(names, "cached");
      }, DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, []);
}

/**
 * Keeps the homescreen widgets current while the app lives, like TTRTracker publishes its data: every load that changed
 * data, coming back to the foreground, going to the background, theme and accent changes, and sign in or out. All from
 * the cache, without a request.
 */
function AndroidWidgetSync() {
  const userId = useAuthStore((state) => state.user?.id);
  const mode = useThemeStore((state) => state.mode);
  // By value: the same accent as a new object is no change and must not redraw the widgets.
  const accentKey = useThemeStore((state) => JSON.stringify(state.accent));

  // The chosen teams and their colors, which the Todos calendar shows.
  const calendarTeams = useTischtennisStore((state) => JSON.stringify(state.calendarTeams));

  useCacheSync();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      // The app holds the freshest data, the widgets get it on the way out and back. Loading happens in the system updates.
      if (state === "background" || state === "active") void updateAllWidgets("cached");
    });
    return () => subscription.remove();
  }, []);

  // Sign in, sign out, switching accounts and a new theme all change what every widget looks like.
  useEffect(() => {
    void updateAllWidgets("cached");
  }, [accentKey, mode, userId]);

  useEffect(() => {
    void updateWidgets(widgetsForQueryRoot("tischtennis"), "cached");
  }, [calendarTeams]);

  return null;
}

/** Mounts the sync on Android only, widgets do not exist on iOS. */
export function WidgetSync() {
  return Platform.OS === "android" ? <AndroidWidgetSync /> : null;
}
