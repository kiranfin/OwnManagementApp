import { onlineManager } from "@tanstack/react-query";
import { householdApi } from "../api/household.api";
import { nutritionApi } from "../api/nutrition.api";
import { notesApi } from "../api/notes.api";
import { shoppingApi } from "../api/shopping.api";
import { todosApi } from "../api/todos.api";
import { watchlistApi } from "../api/watchlist.api";
import { mustQueueNutritionOp, queueNutritionOp } from "../offline/queueNutrition";
import { mustQueueShoppingOp, queueShoppingOp } from "../offline/queueShopping";
import { createTempId } from "../offline/tempId";
import { queryClient } from "../offline/queryClient";
import { ShoppingOp } from "../offline/shoppingOutbox";
import { useNutritionOutboxStore } from "../store/nutritionOutbox.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { HouseholdTask, Note, NutritionDay, ShoppingList, Todo, UniToday, WatchItem } from "../types";
import { isNetworkError } from "../utils/errors";
import { completedHouseholdTask } from "../utils/householdOptimistic";
import { toggleChecklistItem } from "../utils/notes";
import { applyCompletion, splitCompletion } from "../utils/todoCache";
import { GLASS_ML } from "../utils/nutrition";
import { addWaterToDay } from "../utils/nutritionCache";
import { todayDay } from "../utils/nutritionDay";
import { readCached, writeCached } from "./cache";
import { currentToken } from "./session";

/** Draws the widget again from the cache, called between the optimistic change and the request. */
type Redraw = () => Promise<void>;

/**
 * Ticks a todo: shown as done at once, then sent. A widget has no way to show an alert, so a failed request
 * puts the todo back and is logged.
 */
export async function tickTodo(userId: string, todoId: string, redraw: Redraw) {
  const key = ["todos", userId];
  const previous = readCached<Todo[]>(key).data;
  const completedAt = new Date().toISOString();
  await writeCached<Todo[]>(key, (list) => list?.map((todo) => (todo.id === todoId ? { ...todo, completedAt, status: "DONE" } : todo)));
  await redraw();

  try {
    // A repeating todo answers with its next occurrence, which goes into the cache like the app does it.
    const { completed, next } = splitCompletion(await todosApi.complete(currentToken(), todoId));
    await writeCached<Todo[]>(key, (list) => list && applyCompletion(list, completed, next));
    await queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  } catch (error) {
    console.warn("Widget: Todo konnte nicht abgehakt werden", error);
    await writeCached<Todo[]>(key, () => previous);
  }
}

/**
 * Ticks a Uni submission from the Uni widget: it leaves the widget at once, then the todo is completed like in the
 * app. A failed request puts the submission back and is logged.
 */
export async function tickUniDeadline(userId: string, todoId: string, redraw: Redraw) {
  const key = ["uni", "today", userId];
  const previous = readCached<UniToday>(key).data;
  await writeCached<UniToday>(key, (today) => today && { ...today, deadlines: today.deadlines.filter((deadline) => deadline.todoId !== todoId) });
  await redraw();

  try {
    const { completed, next } = splitCompletion(await todosApi.complete(currentToken(), todoId));
    await writeCached<Todo[]>(["todos", userId], (list) => list && applyCompletion(list, completed, next));
    await queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  } catch (error) {
    console.warn("Widget: Abgabe konnte nicht abgehakt werden", error);
    await writeCached<UniToday>(key, () => previous);
  }
}

function toggleItem(lists: ShoppingList[] | undefined, itemId: string, checked: boolean) {
  return lists?.map((list) => ({ ...list, items: list.items.map((item) => (item.id === itemId ? { ...item, checked } : item)) }));
}

/**
 * Ticks (or un-ticks) a shopping item the way the app does: shown at once, sent right away when online, kept in the
 * outbox otherwise, so it also works offline and arrives later.
 */
export async function tickShoppingItem(userId: string, itemId: string, redraw: Redraw) {
  const key = ["shopping-lists", userId];
  const previous = readCached<ShoppingList[]>(key).data;
  const current = previous?.flatMap((list) => list.items).find((item) => item.id === itemId);
  if (!current) return;

  const checked = !current.checked;
  const op: ShoppingOp = { itemId, patch: { checked }, type: "update" };
  await useShoppingOutboxStore.persist.rehydrate();
  await writeCached<ShoppingList[]>(key, (lists) => toggleItem(lists, itemId, checked));
  await redraw();

  if (mustQueueShoppingOp()) {
    queueShoppingOp(userId, op, !onlineManager.isOnline());
    return;
  }
  try {
    await shoppingApi.updateItem(currentToken(), itemId, { checked });
  } catch (error) {
    if (isNetworkError(error)) {
      queueShoppingOp(userId, op, true);
      return;
    }
    console.warn("Widget: Eintrag konnte nicht abgehakt werden", error);
    await writeCached<ShoppingList[]>(key, () => previous);
  }
}

/**
 * Marks a household routine as done: shown as done at once (a placeholder due date, the backend works out the real
 * one), then sent. The answer replaces the placeholder; a failed request puts the routine back and is logged.
 */
export async function tickHousehold(userId: string, taskId: string, redraw: Redraw) {
  const key = ["household", userId];
  const previous = readCached<HouseholdTask[]>(key).data;
  const task = previous?.find((entry) => entry.id === taskId);
  if (task) {
    const placeholder = completedHouseholdTask(task, new Date(), null);
    await writeCached<HouseholdTask[]>(key, (tasks) => tasks?.map((entry) => (entry.id === taskId ? placeholder : entry)));
    await redraw();
  }

  try {
    const updated = await householdApi.complete(currentToken(), taskId);
    await writeCached<HouseholdTask[]>(key, (tasks) => tasks?.map((entry) => (entry.id === taskId ? updated : entry)));
    await queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    await redraw();
  } catch (error) {
    console.warn("Widget: Aufgabe konnte nicht erledigt werden", error);
    await writeCached<HouseholdTask[]>(key, () => previous);
    await redraw();
  }
}

/** Marks an episode as watched: shown at once, then sent. A failed request puts it back and is logged. */
export async function tickEpisode(userId: string, episodeId: string, redraw: Redraw) {
  const key = ["watchlist", userId];
  const previous = readCached<WatchItem[]>(key).data;
  const watchedAt = new Date().toISOString();
  const markWatched = (items: WatchItem[] | undefined) =>
    items?.map((item) => ({
      ...item,
      seasons: item.seasons.map((season) => ({ ...season, episodes: season.episodes.map((episode) => (episode.id === episodeId ? { ...episode, watched: true, watchedAt } : episode)) }))
    }));
  await writeCached<WatchItem[]>(key, markWatched);
  await redraw();

  try {
    await watchlistApi.updateEpisode(currentToken(), episodeId, { watched: true });
  } catch (error) {
    console.warn("Widget: Folge konnte nicht als gesehen markiert werden", error);
    await writeCached<WatchItem[]>(key, () => previous);
  }
}

/** Ticks or unticks one checklist line of a note, the same text change the note screen makes. Rolled back when it fails. */
export async function tickNoteItem(userId: string, noteId: string, lineIndex: number, redraw: Redraw) {
  const key = ["notes", userId, {}];
  const previous = readCached<Note[]>(key).data;
  const current = previous?.find((note) => note.id === noteId);
  if (!current) return;

  const content = toggleChecklistItem(current.content, lineIndex);
  const updatedAt = new Date().toISOString();
  await writeCached<Note[]>(key, (notes) => notes?.map((note) => (note.id === noteId ? { ...note, content, updatedAt } : note)));
  await redraw();

  try {
    await notesApi.update(currentToken(), noteId, { content });
  } catch (error) {
    console.warn("Widget: Notiz konnte nicht gespeichert werden", error);
    await writeCached<Note[]>(key, () => previous);
  }
}

/**
 * Adds a glass of water the way the app does: shown at once, sent right away when online, kept in the outbox otherwise.
 * The day is the one the widget shows. A failed request that is not a connection problem is taken back and logged.
 */
export async function addWaterGlass(userId: string, redraw: Redraw) {
  const day = todayDay();
  const key = ["nutrition", userId, "day", day];
  const clientId = createTempId();
  const input = { clientId, day, kind: "WATER", ml: GLASS_ML } as const;
  const op = { input, type: "addWater" } as const;
  const previous = readCached<NutritionDay>(key).data;
  if (!previous) return;

  await useNutritionOutboxStore.persist.rehydrate();
  await writeCached<NutritionDay>(key, (value) => (value ? addWaterToDay(value, { createdAt: new Date().toISOString(), day, id: clientId, kind: "WATER", ml: GLASS_ML }) : value));
  await redraw();

  if (mustQueueNutritionOp()) {
    queueNutritionOp(userId, op);
    return;
  }
  try {
    await nutritionApi.addWater(currentToken(), input);
  } catch (error) {
    if (isNetworkError(error)) {
      queueNutritionOp(userId, op);
      return;
    }
    console.warn("Widget: Wasser konnte nicht eingetragen werden", error);
    await writeCached<NutritionDay>(key, () => previous);
  }
}
