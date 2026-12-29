import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { mustQueueNutritionOp, queueNutritionOp } from "../offline/queueNutrition";
import { BrushingInput } from "../types";
import { applyBrushingAnswer, putSessionInCache, removeSessionFromCache, sessionFromInput } from "../utils/brushingCache";
import { isNetworkError } from "../utils/errors";

/**
 * Stores a brushing: it shows in the cached lists at once, then goes to the backend, or waits in the Health outbox when
 * there is no connection. Resolves to the error of a refusal (the lists are reloaded then), null on success or when queued.
 */
export async function saveBrushing(queryClient: QueryClient, token: string, userId: string, input: BrushingInput) {
  const op = { input, type: "addBrushing" } as const;
  putSessionInCache(queryClient, userId, sessionFromInput(input));

  try {
    if (mustQueueNutritionOp()) {
      queueNutritionOp(userId, op);
      return null;
    }
    applyBrushingAnswer(queryClient, userId, input, await nutritionApi.addBrushing(token, input));
    return null;
  } catch (error) {
    if (isNetworkError(error)) {
      queueNutritionOp(userId, op);
      return null;
    }
    await queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "brushing"] });
    return error;
  }
}

/** Deletes a brushing. Rejects when the backend refuses, so the caller can bring the entry back. */
export async function removeBrushing(queryClient: QueryClient, token: string, userId: string, id: string) {
  const op = { brushingId: id, type: "removeBrushing" } as const;
  removeSessionFromCache(queryClient, userId, id);

  if (mustQueueNutritionOp()) {
    queueNutritionOp(userId, op);
    return;
  }
  try {
    await nutritionApi.removeBrushing(token, id);
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    queueNutritionOp(userId, op);
  }
}
