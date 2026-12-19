import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { CanteenEntryInput, EntryInput, EntryPatch, nutritionApi } from "../api/nutrition.api";
import { NutritionOp } from "../offline/nutritionOutbox";
import { mustQueueNutritionOp, queueNutritionOp } from "../offline/queueNutrition";
import { createTempId } from "../offline/tempId";
import { useAuthStore } from "../store/auth.store";
import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { DiaryEntry, DrinkKind, Food, Meal, NutritionDay, WaterEntry } from "../types";
import { isNetworkError, userErrorMessage } from "../utils/errors";
import { DRINK_KINDS, DRINK_LABELS, foodRef, scaleValues } from "../utils/nutrition";
import { addEntryToDay, addWaterToDay, clearMealInDay, patchEntry, removeEntryFromDay, removeWaterFromDay, replaceEntriesInDay, replaceEntryInDay, updateEntryInDay } from "../utils/nutritionCache";

/** Changes that are on their way to the backend right now, over all screens. */
const runningChanges = { current: 0 };

export type NewEntry = {
  amount: number;
  day: string;
  meal: Meal;
  /** Called as soon as the entry shows in the cached day, before the backend answered (for the confirmation toast). */
  onShown?: () => void;
  portionLabel?: string;
};

/**
 * Diary and water changes. Every change is written into the cached day right away, so logging feels instant.
 * Changes that cannot reach the backend (offline) stay in the cache and wait in the outbox, anything else that
 * fails is rolled back with an alert. Copying, clearing a meal, canteen dishes and combos need a connection.
 */
export function useNutritionActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const dayRoot = ["nutrition", userId, "day"];

  const patchDay = (day: string, change: (value: NutritionDay) => NutritionDay) =>
    queryClient.setQueryData<NutritionDay>([...dayRoot, day], (value) => (value ? change(value) : value));

  /**
   * Resolves to the response, `null` when the change failed and was rolled back, and `undefined` when it was
   * kept in the outbox. `op` is the queued form of the change, left out for changes that need a connection.
   */
  async function run<T>(errorTitle: string, change: () => void, request: () => Promise<T>, op?: NutritionOp) {
    runningChanges.current += 1;
    await queryClient.cancelQueries({ queryKey: dayRoot });
    const snapshot = queryClient.getQueriesData<NutritionDay>({ queryKey: dayRoot });
    change();

    try {
      if (op && userId && mustQueueNutritionOp()) {
        queueNutritionOp(userId, op);
        return undefined;
      }
      return await request();
    } catch (error) {
      if (op && userId && isNetworkError(error)) {
        queueNutritionOp(userId, op);
        return undefined;
      }
      for (const [key, data] of snapshot) queryClient.setQueryData(key, data);
      showAlert(errorTitle, userErrorMessage(error));
      return null;
    } finally {
      runningChanges.current -= 1;
      // A refetch would overwrite changes that are still waiting in the outbox.
      if (runningChanges.current === 0 && useNutritionOutboxStore.getState().ops.length === 0) {
        for (const name of ["day", "stats", "recent"]) void queryClient.invalidateQueries({ queryKey: ["nutrition", userId, name] });
      }
    }
  }

  /** Logs a food. Resolves to false when it failed (the entry is rolled back). */
  const addEntry = async (food: Food, { amount, day, meal, onShown, portionLabel }: NewEntry) => {
    const clientId = createTempId();
    const input: EntryInput = { amount, clientId, day, meal, portionLabel, ...foodRef(food) };
    const temp: DiaryEntry = {
      ...scaleValues(food, amount),
      amount,
      brand: food.brand,
      clientId,
      comboId: null,
      day,
      foodId: food.id,
      id: clientId,
      meal,
      name: food.name,
      portionLabel: portionLabel ?? null,
      source: "FOOD",
      unit: food.unit
    };
    const created = await run(
      "Eintrag konnte nicht gespeichert werden",
      () => {
        patchDay(day, (value) => addEntryToDay(value, temp));
        onShown?.();
      },
      () => nutritionApi.createEntry(token, input),
      { input, type: "createEntry" }
    );
    // Swap the temporary id for the real one, so edits right after adding already reach the backend.
    if (created) patchDay(day, (value) => replaceEntryInDay(value, clientId, created));
    return created !== null;
  };

  const updateEntry = (entry: DiaryEntry, patch: EntryPatch) =>
    run(
      "Eintrag konnte nicht gespeichert werden",
      () => {
        if (patch.day && patch.day !== entry.day) {
          const target = patch.day;
          patchDay(entry.day, (value) => removeEntryFromDay(value, entry.id));
          patchDay(target, (value) => addEntryToDay(value, { ...patchEntry(entry, patch), day: target }));
        } else {
          patchDay(entry.day, (value) => updateEntryInDay(value, entry.id, patch));
        }
      },
      () => nutritionApi.updateEntry(token, entry.id, patch),
      { entryId: entry.id, patch, type: "updateEntry" }
    );

  const removeEntry = (entry: DiaryEntry) =>
    run(
      "Eintrag konnte nicht gelöscht werden",
      () => patchDay(entry.day, (value) => removeEntryFromDay(value, entry.id)),
      () => nutritionApi.removeEntry(token, entry.id),
      { entryId: entry.id, type: "removeEntry" }
    );

  /** Logs a drink. Juice, soda and milk also show up as a snack, the backend creates that entry. */
  const addWater = async (day: string, ml: number, kind: DrinkKind = "WATER") => {
    const clientId = createTempId();
    const water: WaterEntry = { createdAt: new Date().toISOString(), day, id: clientId, kind, ml };
    const drink = DRINK_KINDS.find((entry) => entry.kind === kind);
    const snack: DiaryEntry | null = drink && drink.kcalPer100 > 0 ? snackOf(water, drink.kcalPer100) : null;
    const created = await run(
      "Getränk konnte nicht gespeichert werden",
      () => patchDay(day, (value) => addWaterToDay(snack ? addEntryToDay(value, snack) : value, water)),
      () => nutritionApi.addWater(token, { clientId, day, kind, ml }),
      { input: { clientId, day, kind, ml }, type: "addWater" }
    );
    return created !== null;
  };

  const removeWater = (water: WaterEntry) =>
    run(
      "Getränk konnte nicht gelöscht werden",
      () => patchDay(water.day, (value) => removeWaterFromDay(value, water.id)),
      () => nutritionApi.removeWater(token, water.id),
      { type: "removeWater", waterId: water.id }
    );

  /** Copies entries into a meal of a day. The copies show at once as temporary entries and are swapped for the real ones. */
  const copyEntries = async (entries: DiaryEntry[], toDay: string, toMeal: Meal) => {
    const copies = entries.map<DiaryEntry>((entry) => {
      const id = createTempId();
      return { ...entry, clientId: id, day: toDay, id, meal: toMeal };
    });
    const created = await run(
      "Einträge konnten nicht kopiert werden",
      () => patchDay(toDay, (value) => copies.reduce(addEntryToDay, value)),
      () => nutritionApi.copyEntries(token, entries.map((entry) => entry.id), toDay, toMeal)
    );
    if (created) {
      patchDay(toDay, (value) =>
        replaceEntriesInDay(value, copies.map((copy) => copy.id), created)
      );
    }
    return created;
  };

  const clearMeal = (day: string, meal: Meal) =>
    run("Mahlzeit konnte nicht geleert werden", () => patchDay(day, (value) => clearMealInDay(value, meal)), () => nutritionApi.clearMeal(token, day, meal));

  const addCanteenEntry = (input: Omit<CanteenEntryInput, "clientId">) =>
    run("Gericht konnte nicht eingetragen werden", () => undefined, () => nutritionApi.createCanteenEntry(token, { ...input, clientId: createTempId() }));

  const logCombo = (comboId: string, day: string, meal: Meal) =>
    run("Kombi konnte nicht eingetragen werden", () => undefined, () => nutritionApi.logCombo(token, comboId, { clientId: createTempId(), day, meal }));

  return { addCanteenEntry, addEntry, addWater, clearMeal, copyEntries, logCombo, removeEntry, removeWater, updateEntry };
}

function snackOf(water: WaterEntry, kcalPer100: number): DiaryEntry {
  const food = { carbs: 0, fat: 0, kcal: kcalPer100, protein: 0 };
  return {
    ...scaleValues(food, water.ml),
    amount: water.ml,
    brand: null,
    clientId: `water:${water.id}`,
    comboId: null,
    day: water.day,
    foodId: null,
    id: `water:${water.id}`,
    meal: "SNACK",
    name: DRINK_LABELS[water.kind],
    portionLabel: null,
    source: "DRINK",
    unit: "ML"
  };
}
