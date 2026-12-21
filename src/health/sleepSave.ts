import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { mustQueueNutritionOp, queueNutritionOp } from "../offline/queueNutrition";
import { SleepNightInput } from "../types";
import { isNetworkError } from "../utils/errors";
import { nightFromInput, putNightInCache, removeNightFromCache } from "../utils/sleepCache";

/**
 * Stores a night: it shows in the cached lists at once, then goes to the backend, or waits in the Health outbox when
 * there is no connection. Resolves to the error of a refusal (the lists are reloaded then), null on success or when queued.
 */
export async function saveNight(queryClient: QueryClient, token: string, userId: string, day: string, input: SleepNightInput) {
  const op = { day, input, type: "putSleep" } as const;
  putNightInCache(queryClient, userId, nightFromInput(day, input));

  try {
    if (mustQueueNutritionOp()) {
      queueNutritionOp(userId, op);
      return null;
    }
    putNightInCache(queryClient, userId, await nutritionApi.putSleep(token, day, input));
    return null;
  } catch (error) {
    if (isNetworkError(error)) {
      queueNutritionOp(userId, op);
      return null;
    }
    await queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "sleep"] });
    return error;
  }
}

/** Deletes the stored night of a day, so the next sync may detect it again. */
export async function removeNight(queryClient: QueryClient, token: string, userId: string, day: string) {
  const op = { day, type: "removeSleep" } as const;
  removeNightFromCache(queryClient, userId, day);

  try {
    if (mustQueueNutritionOp()) {
      queueNutritionOp(userId, op);
      return null;
    }
    await nutritionApi.removeSleep(token, day);
    return null;
  } catch (error) {
    if (isNetworkError(error)) {
      queueNutritionOp(userId, op);
      return null;
    }
    await queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "sleep"] });
    return error;
  }
}
