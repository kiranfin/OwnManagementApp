import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { AppState, AppStateStatus } from "react-native";

/** Connected, and not known to be without internet. `isInternetReachable` is null while the check is still running. */
export function isOnlineState(state: Pick<NetInfoState, "isConnected" | "isInternetReachable">) {
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

/**
 * Feeds the device connection state into TanStack Query, so queries pause while offline and
 * refetch on reconnect. Call once at startup.
 */
export function setupOnlineManager() {
  onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((state) => setOnline(isOnlineState(state))));
}

/** Only an app in the background counts as hidden. "inactive" (a system dialog, the app switcher) still shows the app. */
export function isForegroundState(state: AppStateStatus) {
  return state !== "background";
}

/**
 * Feeds the app state into TanStack Query. React Native has no `visibilitychange`, so without this the query client
 * thinks the app is always in front: `refetchInterval` kept polling in the background whenever JavaScript ran (a
 * widget or notification task wakes it), and coming back to the app did not refresh stale data. Call once at startup.
 */
export function setupFocusManager() {
  focusManager.setEventListener((setFocused) => {
    setFocused(isForegroundState(AppState.currentState));
    const subscription = AppState.addEventListener("change", (state) => setFocused(isForegroundState(state)));
    return () => subscription.remove();
  });
}

/** Whether the device has a connection, updates when it changes. */
export function useIsOnline() {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline()
  );
}
