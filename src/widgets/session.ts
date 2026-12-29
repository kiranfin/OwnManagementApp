import { restoreStoredSession, useAuthStore } from "../store/auth.store";
import { hydrateBackendStore, selectNeedsServer, useBackendStore } from "../store/backend.store";

/** Who a widget loads data for. The token itself is read again for every request, it may be refreshed meanwhile. */
export type WidgetSession = { userId: string };

/**
 * The signed in user, or null when nobody is. A widget can be drawn while the app is closed, so the backend
 * choice and the saved session are read from the device first (skipped when the running app already has them).
 */
export async function loadWidgetSession(): Promise<WidgetSession | null> {
  await hydrateBackendStore();
  if (selectNeedsServer(useBackendStore.getState())) return null;
  if (!useAuthStore.getState().accessToken) await restoreStoredSession();
  const { accessToken, user } = useAuthStore.getState();
  return accessToken && user ? { userId: user.id } : null;
}

/** Access token for the next request. Empty when signed out, the request then fails with 401 like in the app. */
export function currentToken() {
  return useAuthStore.getState().accessToken ?? "";
}
