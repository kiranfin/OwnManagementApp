import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { useHealthConnectStore } from "../store/healthConnect.store";
import { WeightPoint } from "../types";
import { shiftDay, todayDay } from "../utils/nutritionDay";
import { hasHealthPermissions, readDayActivity, readRecentWeights } from "./healthConnect";

/** Days that are read again on every sync, so activity that arrives late (a watch that syncs later) is not lost. */
const ACTIVITY_DAYS = 2;
const WEIGHT_DAYS = 30;

/**
 * Sends steps and active kcal of today and yesterday to the backend, and adds new weights, whenever the app comes to the
 * front. Does nothing until it is switched on in Ziele. Renders nothing.
 */
export function HealthConnectSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const activity = useHealthConnectStore((state) => state.activity);
  const weight = useHealthConnectStore((state) => state.weight);
  const queryClient = useQueryClient();
  // The last numbers sent per day, so an unchanged day is not sent again.
  const sent = useRef(new Map<string, string>());

  useEffect(() => {
    if (!token || !userId || (!activity && !weight)) return;

    async function syncActivity(accessToken: string) {
      for (let offset = 0; offset < ACTIVITY_DAYS; offset += 1) {
        const day = shiftDay(todayDay(), -offset);
        const values = await readDayActivity(day);
        const key = `${values.steps}:${values.activeKcal}`;
        if (sent.current.get(day) === key) continue;
        await nutritionApi.putActivity(accessToken, day, values);
        sent.current.set(day, key);
      }
      await queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "day"] });
    }

    async function syncWeight(accessToken: string) {
      const known = new Set((await nutritionApi.weight(accessToken)).map((point: WeightPoint) => point.day));
      const fresh = (await readRecentWeights(WEIGHT_DAYS)).filter((point) => !known.has(point.day));
      for (const point of fresh) await nutritionApi.putWeight(accessToken, point.day, point.kg);
      if (fresh.length > 0) await queryClient.invalidateQueries({ queryKey: ["nutrition", userId] });
    }

    async function sync(accessToken: string) {
      if (!(await hasHealthPermissions())) return;
      if (activity) await syncActivity(accessToken);
      if (weight) await syncWeight(accessToken);
    }

    // A failed sync is only tried again at the next start or return to the app, nothing else depends on it.
    const run = () => void sync(token).catch((error) => console.warn("Health Connect konnte nicht gelesen werden", error));
    run();
    const subscription = AppState.addEventListener("change", (state) => state === "active" && run());
    return () => subscription.remove();
  }, [activity, queryClient, token, userId, weight]);

  return null;
}
