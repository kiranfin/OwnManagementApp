import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useAuthStore } from "../store/auth.store";
import { useBrushStore } from "../store/brush.store";
import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { sendBrushRecords, syncBrush } from "./brushImport";
import { isToothbrushSupported } from "./toothbrush";

/** The brush is not asked again for this long, every return to the app would connect to it otherwise. */
const MIN_FETCH_GAP_MS = 10 * 60_000;

/** Reads the toothbrush on start and when the app comes back, and stores what was fetched in the background. */
export function BrushSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  // Without a connection a brushing waits in the outbox, which must be loaded first or it would be overwritten.
  const outboxReady = useNutritionOutboxStore((state) => state.hasHydrated);
  const queryClient = useQueryClient();
  const lastFetch = useRef(0);

  useEffect(() => {
    if (!token || !userId || !outboxReady || !isToothbrushSupported()) return;
    const context = { queryClient, token, userId };
    const run = () => {
      useBrushStore.getState().refresh();
      const due = Date.now() - lastFetch.current >= MIN_FETCH_GAP_MS;
      if (due) lastFetch.current = Date.now();
      // A brush out of reach or Bluetooth switched off is normal here, the settings page shows the last fetch.
      void (due ? syncBrush(context) : sendBrushRecords(context)).catch((error) => console.warn("Zahnbürste konnte nicht gelesen werden", error));
    };
    run();
    const subscription = AppState.addEventListener("change", (state) => state === "active" && run());
    return () => subscription.remove();
  }, [outboxReady, queryClient, token, userId]);

  return null;
}
