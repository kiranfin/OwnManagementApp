import { useEffect } from "react";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { DiaryEntry, NutritionDay, WaterEntry } from "../types";
import { applyBrushingAnswer } from "../utils/brushingCache";
import { putNightInCache } from "../utils/sleepCache";
import { isNetworkError, userErrorMessage } from "../utils/errors";
import { useIsOnline } from "./network";
import { NutritionOp } from "./nutritionOutbox";
import { queryClient } from "./queryClient";
import { showToast } from "../store/toast.store";

let flushing = false;

/** Swaps a temporary entry for the real one in every cached day. */
function replaceInDays(userId: string, tempId: string, entry: DiaryEntry | WaterEntry, kind: "entries" | "water") {
  queryClient.setQueriesData<NutritionDay>({ queryKey: ["nutrition", userId, "day"] }, (day) => {
    if (!day) return day;
    if (kind === "water") return { ...day, water: { ...day.water, entries: day.water.entries.map((item) => (item.id === tempId ? (entry as WaterEntry) : item)) } };
    return { ...day, meals: day.meals.map((meal) => ({ ...meal, entries: meal.entries.map((item) => (item.id === tempId ? (entry as DiaryEntry) : item)) })) };
  });
}

/** Sends one operation. After a create the temporary item is replaced by the real one. */
async function sendOp(token: string, userId: string, op: NutritionOp) {
  const store = useNutritionOutboxStore.getState();

  if (op.type === "createEntry") {
    const created = await nutritionApi.createEntry(token, op.input);
    store.remap(op.input.clientId, created.id);
    replaceInDays(userId, op.input.clientId, created, "entries");
  } else if (op.type === "addWater") {
    const created = await nutritionApi.addWater(token, op.input);
    store.remap(op.input.clientId, created.id);
    replaceInDays(userId, op.input.clientId, created, "water");
  } else if (op.type === "putSleep") {
    putNightInCache(queryClient, userId, await nutritionApi.putSleep(token, op.day, op.input));
  } else if (op.type === "addBrushing") {
    const answer = await nutritionApi.addBrushing(token, op.input);
    if (answer.session) store.remap(op.input.clientId, answer.session.id);
    applyBrushingAnswer(queryClient, userId, op.input, answer);
  } else if (op.type === "removeSleep") await nutritionApi.removeSleep(token, op.day);
  else if (op.type === "removeBrushing") await nutritionApi.removeBrushing(token, op.brushingId);
  else if (op.type === "updateEntry") await nutritionApi.updateEntry(token, op.entryId, op.patch);
  else if (op.type === "removeEntry") await nutritionApi.removeEntry(token, op.entryId);
  else await nutritionApi.removeWater(token, op.waterId);
}

/** Sends operations until the queue is empty. Returns false when it stopped early (no connection, or another account is active). */
async function drainOutbox(token: string, userId: string) {
  const store = useNutritionOutboxStore.getState();

  for (let op = store.ops[0]; op; op = useNutritionOutboxStore.getState().ops[0]) {
    if (useNutritionOutboxStore.getState().userId !== userId) return false;
    store.setSending(true);
    try {
      await sendOp(token, userId, op);
    } catch (error) {
      if (isNetworkError(error)) return false;
      // The backend refused this change (for example the entry was deleted elsewhere). It can never succeed, so it is dropped.
      console.warn("Health: Änderung wurde verworfen", op, error);
      showToast({ text: `Eine Änderung konnte nicht gesendet werden: ${userErrorMessage(error)}`, tone: "error" });
    } finally {
      store.setSending(false);
    }
    store.finishFirst();
  }

  return true;
}

async function flushOutbox(token: string, userId: string) {
  if (flushing) return;
  flushing = true;
  let drained = false;

  try {
    drained = await drainOutbox(token, userId);
  } finally {
    flushing = false;
  }

  if (!drained) return;
  // A change added while the last one was on its way is still waiting.
  if (useNutritionOutboxStore.getState().ops.length > 0) return flushOutbox(token, userId);

  // Everything is sent: load the real state, which also brings in what other devices changed meanwhile.
  await queryClient.invalidateQueries({ queryKey: ["nutrition", userId] });
}

/** Sends the Health changes made offline once a connection is there, on app start and whenever a change is added while online. */
export function NutritionOutboxSync() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const hydrated = useNutritionOutboxStore((state) => state.hasHydrated);
  const owner = useNutritionOutboxStore((state) => state.userId);
  const opCount = useNutritionOutboxStore((state) => state.ops.length);
  const online = useIsOnline();

  useEffect(() => {
    if (!hydrated || !online || !token || !userId || owner !== userId || opCount === 0) return;
    flushOutbox(token, userId).catch((error) => console.warn("Health konnte nicht synchronisiert werden", error));
  }, [hydrated, online, opCount, owner, token, userId]);

  return null;
}
