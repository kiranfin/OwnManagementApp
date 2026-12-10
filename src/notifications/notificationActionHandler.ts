import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { householdApi } from "../api/household.api";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { useNotificationSnoozeStore } from "../store/notificationSnooze.store";
import { HouseholdTask, Todo } from "../types";
import { addDays, shiftTodoToTomorrow } from "../utils/todoDates";
import { readCached, writeCached } from "../widgets/cache";
import { tickHousehold, tickTodo } from "../widgets/actions";
import { widgetsForQueryRoot } from "../widgets/registry";
import { currentToken } from "../widgets/session";
import { updateWidgets } from "../widgets/updates";
import { LATER_ACTION } from "./notificationCategories";
import { EVENING_HOUR, householdCategoryFor, kindForCategory, NotificationKindId, REMINDER_ACTIONS } from "./notificationKinds";
import { buildDateRequest } from "./requests/dateRequest";
import { HEALTH_WATER_CATEGORY } from "./requests/healthRequests";
import { householdSnoozeId, isReminderOf, todoSnoozeId } from "./requests/reminderIds";
import { buildTodoRequests } from "./requests/todoRequests";
import { snoozeKey, WATER_SNOOZE_ID, WATER_SNOOZE_KEY } from "./requests/snooze";

/** What an action needs of a notification response, so the foreground listener and the background task can both pass theirs. */
export type NotificationActionResponse = Pick<Notifications.NotificationResponse, "actionIdentifier" | "notification">;

const SHORT_SNOOZE_MINUTES = 15;
const HOUR_SNOOZE_MINUTES = 60;
const WATER_SNOOZE_MINUTES = 30;
const MINUTE_MS = 60_000;

/** Presses already handled in this process. The same press can reach the foreground listener and the background task. */
const handled = new Set<string>();

const inMinutes = (minutes: number, now: Date) => new Date(now.getTime() + minutes * MINUTE_MS);

function eveningToday(now: Date) {
  const evening = new Date(now);
  evening.setHours(EVENING_HOUR, 0, 0, 0);
  return evening > now ? evening : addDays(evening, 1);
}

/** Only the text values of the notification data, which is all the reminders put in. */
function textData(data: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/** Redraws the widgets that show the data an action changed, Android only. */
function redrawer(root: string) {
  return async () => {
    if (Platform.OS === "android") await updateWidgets(widgetsForQueryRoot(root), "cached");
  };
}

/** Stores the snooze and plans its reminder right now, so it also comes back when the app is not opened again. */
async function snoozeReminder(response: NotificationActionResponse, key: string, until: Date) {
  useNotificationSnoozeStore.getState().snooze(key, until);

  const { content } = response.notification.request;
  const kind = kindForCategory(content.categoryIdentifier);
  const itemId = typeof content.data.itemId === "string" ? content.data.itemId : null;
  const snoozeId = snoozeIdFor(kind, itemId);
  const category = kind === "household" ? householdCategoryFor(until) : content.categoryIdentifier;

  await Notifications.scheduleNotificationAsync(
    buildDateRequest({ body: content.body ?? "", categoryIdentifier: category ?? undefined, data: textData(content.data), date: until, identifier: snoozeId, kind: kind ?? undefined, title: content.title ?? "" })
  );
}

/** Identifier of the snooze reminder, one per item so a new snooze replaces the old one. */
function snoozeIdFor(kind: NotificationKindId | null, itemId: string | null) {
  if (!itemId) return WATER_SNOOZE_ID;
  return kind === "household" ? householdSnoozeId(itemId) : todoSnoozeId(itemId);
}

async function dismiss(identifier: string) {
  await Notifications.dismissNotificationAsync(identifier);
}

/** Cancels every pending reminder of the item. The next plan of the scheduler brings back what is still needed. */
async function cancelReminders(kind: "household" | "todo", itemId: string) {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(pending.filter((request) => isReminderOf(kind, itemId, request.identifier)).map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)));
}

/** The item is finished for now (done or moved): its reminders and snooze go. */
async function closeItem(kind: "household" | "todo", itemId: string) {
  useNotificationSnoozeStore.getState().clear(snoozeKey(kind === "todo" ? "todos" : kind, itemId));
  await cancelReminders(kind, itemId);
}

/**
 * The notification is already gone when a request fails, so it comes back later: the work could not be done (offline, server
 * down) and the user must not lose the reminder. A snooze is cheap and works without the network.
 */
async function retryLater(response: NotificationActionResponse, key: string, now: Date) {
  await snoozeReminder(response, key, inMinutes(SHORT_SNOOZE_MINUTES, now));
}

/** Ticks the todo. Its reminders only go when that worked, `tickTodo` puts the todo back in the cache when the request failed. */
async function completeTodo(response: NotificationActionResponse, userId: string, todoId: string, now: Date) {
  await tickTodo(userId, todoId, redrawer("todos"));
  const done = readCached<Todo[]>(["todos", userId]).data?.find((item) => item.id === todoId)?.status === "DONE";
  if (done) await closeItem("todo", todoId);
  else await retryLater(response, snoozeKey("todos", todoId), now);
}

/**
 * Moves the todo to tomorrow like "Morgen" in the app: shown at once in the cache, then sent. The device calendar entry
 * catches up on the next app start (`CalendarSync`).
 */
async function moveTodoToTomorrow(response: NotificationActionResponse, userId: string, todoId: string, now: Date) {
  const key = ["todos", userId];
  const previous = readCached<Todo[]>(key).data;
  const todo = previous?.find((item) => item.id === todoId);
  if (!todo) {
    console.warn("Benachrichtigung: Todo nicht gefunden, es wurde nicht verschoben", todoId);
    return;
  }

  const shift = shiftTodoToTomorrow(todo);
  await writeCached<Todo[]>(key, (list) => list?.map((item) => (item.id === todoId ? { ...item, ...shift } : item)));
  await redrawer("todos")();

  try {
    const updated = await todosApi.update(currentToken(), todoId, shift);
    await writeCached<Todo[]>(key, (list) => list?.map((item) => (item.id === todoId ? updated : item)));
    await closeItem("todo", todoId);
    // The new time is planned at once, the scheduler would only do it on the next app start.
    await Promise.all(buildTodoRequests([updated], {}).map((request) => Notifications.scheduleNotificationAsync(request)));
  } catch (error) {
    console.warn("Benachrichtigung: Todo konnte nicht auf morgen verschoben werden", error);
    await writeCached<Todo[]>(key, () => previous);
    await retryLater(response, snoozeKey("todos", todoId), now);
  }
}

function sameInstant(a: string | null | undefined, b: string | undefined) {
  return Boolean(a && b) && new Date(a ?? "").getTime() === new Date(b ?? "").getTime();
}

/**
 * Marks the routine done, unless it already was: a reminder that is still on the screen after the partner did it must not
 * complete the next round. The reminder knows the due date it was made for, the routine must still have it.
 */
async function completeHousehold(response: NotificationActionResponse, userId: string, taskId: string, now: Date) {
  const dueAt = response.notification.request.content.data.dueAt;
  const dueText = typeof dueAt === "string" ? dueAt : undefined;
  try {
    const task = await householdApi.get(currentToken(), taskId);
    // Already done elsewhere: nothing to do, the plan for the new due date stays.
    if (!sameInstant(task.nextDueAt, dueText)) return;
  } catch (error) {
    console.warn("Benachrichtigung: Aufgabe konnte nicht geprüft werden, sie wurde nicht erledigt", error);
    await retryLater(response, snoozeKey("household", taskId), now);
    return;
  }

  await tickHousehold(userId, taskId, redrawer("household"));
  const moved = readCached<HouseholdTask[]>(["household", userId]).data?.find((task) => task.id === taskId);
  if (moved && !sameInstant(moved.nextDueAt, dueText)) await closeItem("household", taskId);
  else await retryLater(response, snoozeKey("household", taskId), now);
}

/**
 * True when the reminder is out of date: the cached item is done or moved on since. A snooze of such a reminder would
 * bring back a notification for something that is finished. No cached item counts as not stale.
 */
function isStale(kind: NotificationKindId, response: NotificationActionResponse, userId: string, itemId: string) {
  if (kind === "todo") {
    const todo = readCached<Todo[]>(["todos", userId]).data?.find((item) => item.id === itemId);
    return Boolean(todo && todo.status !== "OPEN");
  }
  const dueAt = response.notification.request.content.data.dueAt;
  const task = readCached<HouseholdTask[]>(["household", userId]).data?.find((item) => item.id === itemId);
  return Boolean(task && !sameInstant(task.nextDueAt, typeof dueAt === "string" ? dueAt : undefined));
}

async function handleTodoAction(response: NotificationActionResponse, userId: string, todoId: string, now: Date) {
  const action = response.actionIdentifier;
  if (action === REMINDER_ACTIONS.done) await completeTodo(response, userId, todoId, now);
  if (action === REMINDER_ACTIONS.tomorrow) await moveTodoToTomorrow(response, userId, todoId, now);
  if (action === REMINDER_ACTIONS.inFifteenMinutes) await snoozeReminder(response, snoozeKey("todos", todoId), inMinutes(SHORT_SNOOZE_MINUTES, now));
}

async function handleHouseholdAction(response: NotificationActionResponse, userId: string, taskId: string, now: Date) {
  const action = response.actionIdentifier;
  if (action === REMINDER_ACTIONS.done) await completeHousehold(response, userId, taskId, now);
  if (action === REMINDER_ACTIONS.evening) await snoozeReminder(response, snoozeKey("household", taskId), eveningToday(now));
  if (action === REMINDER_ACTIONS.inOneHour) await snoozeReminder(response, snoozeKey("household", taskId), inMinutes(HOUR_SNOOZE_MINUTES, now));
}

async function handleItemAction(kind: NotificationKindId, response: NotificationActionResponse, itemId: string, now: Date) {
  const userId = useAuthStore.getState().user?.id;
  if (!userId) {
    console.warn("Benachrichtigung: Nicht angemeldet, die Aktion wurde nicht ausgeführt");
    return;
  }
  const snoozing = response.actionIdentifier !== REMINDER_ACTIONS.done && response.actionIdentifier !== REMINDER_ACTIONS.tomorrow;
  if (snoozing && isStale(kind, response, userId, itemId)) return;
  if (kind === "todo") await handleTodoAction(response, userId, itemId, now);
  else await handleHouseholdAction(response, userId, itemId, now);
}

/** Every button this file handles. "+250 ml" is not one of them, the app does that itself. */
const BUTTONS = new Set<string>([...Object.values(REMINDER_ACTIONS), LATER_ACTION]);

/**
 * Does the work of a notification button: done, snooze or move to tomorrow, for todos, household routines and the water
 * reminder ("Später"). Taps on the notification itself and other buttons are ignored. Used by the foreground listener
 * and by the background task, a press is handled once. The notification goes away first, so the press shows an effect at
 * once (Android keeps a notification after a button press, and starting the background app can take seconds).
 * Failed requests are logged and bring the reminder back later.
 */
export async function handleNotificationAction(response: NotificationActionResponse, now = new Date()) {
  const { content, identifier } = response.notification.request;
  const pressKey = `${identifier}:${response.actionIdentifier}`;
  if (!BUTTONS.has(response.actionIdentifier) || handled.has(pressKey)) return;
  handled.add(pressKey);
  await dismiss(identifier);

  if (content.categoryIdentifier === HEALTH_WATER_CATEGORY) {
    if (response.actionIdentifier === LATER_ACTION) await snoozeReminder(response, WATER_SNOOZE_KEY, inMinutes(WATER_SNOOZE_MINUTES, now));
    return;
  }

  const kind = kindForCategory(content.categoryIdentifier);
  const itemId = content.data.itemId;
  if (kind && typeof itemId === "string") await handleItemAction(kind, response, itemId, now);
}
