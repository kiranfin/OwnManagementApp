import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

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

/** Whether the device has a connection, updates when it changes. */
export function useIsOnline() {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline()
  );
}
