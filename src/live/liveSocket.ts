import { AppState } from "react-native";
import { getApiUrl } from "../api/client";
import { useAuthStore } from "../store/auth.store";
import { LiveConnection, SocketLike, socketUrl } from "./liveConnection";

/** The app's one live socket. Screens use it through `useLiveEvent` and `useLiveStatus` (`src/hooks/useLive.ts`). */
export const liveSocket = new LiveConnection({
  createSocket: (url) => new WebSocket(url) as unknown as SocketLike,
  getToken: () => useAuthStore.getState().accessToken,
  getUrl: () => socketUrl(getApiUrl()),
  refreshToken: () => useAuthStore.getState().refreshSession()
});

// A socket in the background only costs battery, the data is loaded again when the app comes back.
AppState.addEventListener("change", (state) => liveSocket.setActive(state === "active"));
