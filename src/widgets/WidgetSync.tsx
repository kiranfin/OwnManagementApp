import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { queryClient } from "../offline/queryClient";
import { useAuthStore } from "../store/auth.store";
import { useThemeStore } from "../store/theme.store";
import { WidgetName, widgetsForQueryRoot } from "./registry";
import { updateAllWidgets, updateWidgets } from "./updates";

/** A burst of cache updates (a refresh touches many queries) becomes one redraw. */
const DEBOUNCE_MS = 2000;

/** Redraws the widgets from the cache whenever data they show changes in the app. Android only. */
function useCacheSync() {
  useEffect(() => {
    const pending = new Set<WidgetName>();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      // Only a finished load changes data. "fetch", "invalidate" and the like fire for every request and would redraw for nothing.
      if (event.type !== "updated" || event.action.type !== "success") return;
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
 * Keeps the homescreen widgets current while the app lives: data changes (from the cache, no request), coming back to
 * the foreground, going to the background (loads fresh data for the widgets), theme and accent changes, and sign in or out.
 */
function AndroidWidgetSync() {
  const userId = useAuthStore((state) => state.user?.id);
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);

  useCacheSync();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") void updateAllWidgets("fresh");
      if (state === "active") void updateAllWidgets("cached");
    });
    return () => subscription.remove();
  }, []);

  // Sign in, sign out, switching accounts and a new theme all change what every widget looks like.
  useEffect(() => {
    void updateAllWidgets("cached");
  }, [accent, mode, userId]);

  return null;
}

/** Mounts the sync on Android only, widgets do not exist on iOS. */
export function WidgetSync() {
  return Platform.OS === "android" ? <AndroidWidgetSync /> : null;
}
