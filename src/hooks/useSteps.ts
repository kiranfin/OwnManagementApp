import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { Platform } from "react-native";
import { showAlert } from "../store/alert.store";
import { nutritionApi } from "../api/nutrition.api";
import { isHealthConnectAvailable, readHourlySteps, requestHealthPermissions } from "../health/healthConnect";
import { useAuthStore } from "../store/auth.store";
import { useHealthConnectStore } from "../store/healthConnect.store";

/** Health Connect reads only change while the user walks, so a few minutes are fresh enough. */
const HOURLY_STALE_MS = 5 * 60_000;

/** True on Android once steps are switched on in Ziele. iOS has no Health Connect, so steps stay hidden there. */
export function useStepsConnected() {
  const activity = useHealthConnectStore((state) => state.activity);
  return Platform.OS === "android" && activity;
}

/** Asks Health Connect for the permissions and switches steps on, the same as the Aktivität switch in Ziele. */
export function useConnectSteps() {
  const setActivity = useHealthConnectStore((state) => state.setActivity);

  return useCallback(async () => {
    if (!(await isHealthConnectAvailable())) {
      showAlert("Health Connect", "Health Connect ist auf diesem Gerät nicht verfügbar. Installiere oder aktualisiere es im Play Store.", undefined, { tone: "info" });
      return;
    }
    if (await requestHealthPermissions()) {
      setActivity(true);
      return;
    }
    showAlert("Health Connect", "Ohne Erlaubnis kann die App keine Schritte lesen. Du kannst sie in Health Connect jederzeit erteilen.", undefined, { tone: "info" });
  }, [setActivity]);
}

/** Steps and active kcal per day from the backend, for the week and month views and the streak. */
export function useStepsRange(from: string, to: string, enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: enabled && Boolean(token && userId),
    // A new day keeps the last one on screen (faded by DaySwipe) until it arrived, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
    queryFn: () => nutritionApi.activity(token ?? "", from, to),
    queryKey: ["nutrition", userId, "activity", from, to]
  });
}

/** Steps per hour of one day, read on the device from Health Connect (the backend keeps only day totals). */
export function useHourlySteps(day: string, enabled: boolean) {
  return useQuery({
    enabled,
    queryFn: () => readHourlySteps(day),
    queryKey: ["healthConnect", "hourly", day],
    staleTime: HOURLY_STALE_MS
  });
}
