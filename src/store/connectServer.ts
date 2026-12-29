import { useAuthStore } from "./auth.store";
import { useBackendStore } from "./backend.store";

/** Moves the app to the given API. Sessions of another server are dropped first, they mean nothing there. */
export async function connectServer(apiUrl: string) {
  const { serverUrl } = useBackendStore.getState();
  if (serverUrl && serverUrl !== apiUrl) await useAuthStore.getState().forgetServer();

  useBackendStore.getState().setUrl("server", apiUrl);
  useBackendStore.getState().setEditingServer(false);
  // Right after an update the session of this server may still be on the device.
  await useAuthStore.getState().bootstrap();
}
