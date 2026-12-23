import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { useNutritionProfile } from "../hooks/useNutritionProfile";
import { useAuthStore } from "../store/auth.store";
import { useSleepStore } from "../store/sleep.store";
import { syncSleep } from "./sleepSync";

/** Reading the usage log and Health Connect is cheap, but switching apps every few seconds must not repeat it. */
const MIN_SYNC_GAP_MS = 10 * 60_000;

/**
 * Works out the nights of the last days whenever the app comes to the front, once the first start of the sleep page was
 * finished. There is no background service: Android keeps the event log, the app reads it when it opens. Renders nothing.
 */
export function SleepNightSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const setupDone = useSleepStore((state) => state.setupDone);
  const profile = useNutritionProfile().data?.profile;
  const queryClient = useQueryClient();
  const sleepSource = profile?.sleepSource;
  const sleepLatencyMin = profile?.sleepLatencyMin;

  useEffect(() => {
    if (Platform.OS !== "android" || !token || !userId || !setupDone || !sleepSource || sleepLatencyMin === undefined) return;
    let lastSync = 0;
    // A failed sync is only tried again at the next start or return to the app, nothing else depends on it.
    const run = () => {
      if (Date.now() - lastSync < MIN_SYNC_GAP_MS) return;
      lastSync = Date.now();
      void syncSleep({ profile: { sleepLatencyMin, sleepSource }, queryClient, token, userId }).catch((error) => console.warn("Schlaf konnte nicht berechnet werden", error));
    };
    run();
    const subscription = AppState.addEventListener("change", (state) => state === "active" && run());
    return () => subscription.remove();
  }, [queryClient, setupDone, sleepLatencyMin, sleepSource, token, userId]);

  return null;
}
