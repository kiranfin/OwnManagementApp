import * as SecureStore from "expo-secure-store";
import { NativeModules } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type BackendTarget = "local" | "server";

const FALLBACK_URL = "http://localhost:3000/api";

function stripTrailingSlash(url: string) {
  return url.trim().replace(/\/+$/, "");
}

// Request paths start with "/", so a trailing slash in the env URL would produce "//" in every request.
export const defaultServerUrl = stripTrailingSlash(
  process.env.EXPO_PUBLIC_SERVER_API_URL ?? process.env.EXPO_PUBLIC_API_URL ?? FALLBACK_URL
);
const LOCAL_BACKEND_PORT = 3000;

// The dev client loads its bundle from Metro on the PC, so the host in the bundle URL is the PC's address.
function detectPcHost() {
  const scriptUrl = (NativeModules.SourceCode as { scriptURL?: string } | undefined)?.scriptURL;
  const host = scriptUrl?.match(/^https?:\/\/([^/:]+)/)?.[1];

  if (!host || host === "localhost" || host === "127.0.0.1") return null;
  if (/(exp\.direct|ngrok)/.test(host)) return null; // tunnel hosts do not reach port 3000

  return host;
}

const detectedPcHost = __DEV__ ? detectPcHost() : null;

export const autoLocalUrl = detectedPcHost ? `http://${detectedPcHost}:${LOCAL_BACKEND_PORT}/api` : null;
export const defaultLocalUrl = stripTrailingSlash(process.env.EXPO_PUBLIC_LOCAL_API_URL ?? autoLocalUrl ?? FALLBACK_URL);

type BackendState = {
  localUrl: string | null;
  serverUrl: string | null;
  target: BackendTarget;
  setTarget: (target: BackendTarget) => void;
  setUrl: (target: BackendTarget, url: string) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

function normalizeUrl(url: string) {
  const trimmed = stripTrailingSlash(url);
  return trimmed.length ? trimmed : null;
}

// The backend switch only exists in dev builds. Preview/production builds always use the server.
export const backendSwitchEnabled = __DEV__;

export const useBackendStore = create<BackendState>()(
  persist(
    (set) => ({
      localUrl: null,
      serverUrl: null,
      target: "server",
      setTarget: (target) => set({ target }),
      setUrl: (target, url) => set(target === "local" ? { localUrl: normalizeUrl(url) } : { serverUrl: normalizeUrl(url) })
    }),
    {
      name: "backend-settings",
      skipHydration: true,
      storage: createJSONStorage(() => storage)
    }
  )
);

export function resolveBackendUrl(target: BackendTarget, state = useBackendStore.getState()) {
  // The PC address is re-detected from the Metro bundle URL on every app start, so it follows the current network
  // (home, university, ...). A stored/manual URL is only used when detection is not possible.
  if (target === "local") return autoLocalUrl ?? state.localUrl ?? defaultLocalUrl;
  return state.serverUrl ?? defaultServerUrl;
}

export function getActiveBackendTarget(): BackendTarget {
  return backendSwitchEnabled ? useBackendStore.getState().target : "server";
}

export function getApiUrl() {
  return resolveBackendUrl(getActiveBackendTarget());
}

export async function hydrateBackendStore() {
  if (backendSwitchEnabled) {
    await useBackendStore.persist.rehydrate();
  }
}
