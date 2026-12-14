import * as Notifications from "expo-notifications";
import { householdApi } from "../api/household.api";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { useNotificationSnoozeStore } from "../store/notificationSnooze.store";
import { HouseholdTask, Todo } from "../types";
import { readCached, writeCached } from "../widgets/cache";
import { tickEpisode, tickHousehold, tickTodo } from "../widgets/actions";
import { handleNotificationAction, NotificationActionResponse } from "./notificationActionHandler";
import { LATER_ACTION } from "./notificationCategories";
import { HOUSEHOLD_CATEGORY, REMINDER_ACTIONS, TODO_CATEGORY, WATCH_EPISODE_CATEGORY } from "./notificationKinds";

jest.mock("expo-notifications", () => ({
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  dismissNotificationAsync: jest.fn().mockResolvedValue(undefined),
  getAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("id"),
  SchedulableTriggerInputTypes: { DATE: "date" }
}));
jest.mock("../api/household.api", () => ({ householdApi: { get: jest.fn() } }));
jest.mock("../api/todos.api", () => ({ todosApi: { update: jest.fn() } }));
jest.mock("../widgets/actions", () => ({ tickEpisode: jest.fn(), tickHousehold: jest.fn(), tickTodo: jest.fn() }));
jest.mock("../widgets/cache", () => ({ readCached: jest.fn(), writeCached: jest.fn().mockResolvedValue(undefined) }));
jest.mock("../widgets/registry", () => ({ widgetsForQueryRoot: () => [] }));
jest.mock("../widgets/session", () => ({ currentToken: () => "token" }));
jest.mock("../widgets/updates", () => ({ updateWidgets: jest.fn() }));

const NOW = new Date(2026, 11, 10, 15, 0);
const dueAt = new Date(2026, 11, 8, 14, 0).toISOString();
let counter = 0;

function press(category: string, action: string, data: Record<string, string>): NotificationActionResponse {
  counter += 1;
  return {
    actionIdentifier: action,
    notification: { date: 0, request: { content: { body: "Text", categoryIdentifier: category, data, title: "Titel" }, identifier: `n${counter}`, trigger: null } }
  } as unknown as NotificationActionResponse;
}

const todoPress = (action: string) => press(TODO_CATEGORY, action, { itemId: "t1", module: "todos" });
const householdPress = (action: string) => press(HOUSEHOLD_CATEGORY, action, { dueAt, itemId: "h1", module: "household" });
const snoozeOf = (key: string) => useNotificationSnoozeStore.getState().snoozes[key];
const scheduled = () => jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([request]) => request);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(readCached).mockReturnValue({ data: undefined, offline: false, updatedAt: null });
  useAuthStore.setState({ user: { id: "u1" } as never });
  useNotificationSnoozeStore.setState({ snoozes: {} });
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([{ identifier: "todo-start-t1" }, { identifier: "household-due-h1-2026-12-11" }, { identifier: "household-due-h2-2026-12-11" }] as never);
});

describe("household buttons", () => {
  it("completes the routine when it still has the due date of the reminder, then drops its reminders", async () => {
    jest.mocked(householdApi.get).mockResolvedValue({ id: "h1", nextDueAt: dueAt } as HouseholdTask);
    jest.mocked(tickHousehold).mockImplementation(async () => undefined);
    jest.mocked(readCached).mockReturnValue({ data: [{ id: "h1", nextDueAt: new Date(2026, 11, 15, 14, 0).toISOString() }], offline: false, updatedAt: 1 });

    await handleNotificationAction(householdPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(tickHousehold).toHaveBeenCalledWith("u1", "h1", expect.any(Function));
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("household-due-h1-2026-12-11");
  });

  it("does not complete a stale reminder, the routine was done by someone else meanwhile", async () => {
    jest.mocked(householdApi.get).mockResolvedValue({ id: "h1", nextDueAt: new Date(2026, 11, 15, 14, 0).toISOString() } as HouseholdTask);

    await handleNotificationAction(householdPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(tickHousehold).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalled();
  });

  it("does not complete when the routine cannot be checked, and brings the reminder back in 15 minutes", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    jest.mocked(householdApi.get).mockRejectedValue(new Error("offline"));

    await handleNotificationAction(householdPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(tickHousehold).not.toHaveBeenCalled();
    expect(scheduled()[0]).toMatchObject({ identifier: "household-snooze-h1", trigger: { date: new Date(2026, 11, 10, 15, 15) } });
  });

  it("brings the reminder back when completing failed", async () => {
    jest.mocked(householdApi.get).mockResolvedValue({ id: "h1", nextDueAt: dueAt } as HouseholdTask);
    jest.mocked(readCached).mockReturnValue({ data: [{ id: "h1", nextDueAt: dueAt }], offline: false, updatedAt: 1 });

    await handleNotificationAction(householdPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(scheduled()[0]).toMatchObject({ identifier: "household-snooze-h1" });
  });

  it("makes the notification go away before any request is made", async () => {
    const order: string[] = [];
    jest.mocked(Notifications.dismissNotificationAsync).mockImplementation(async () => void order.push("dismiss"));
    jest.mocked(householdApi.get).mockImplementation(async () => {
      order.push("request");
      return { id: "h1", nextDueAt: new Date(2026, 11, 15).toISOString() } as HouseholdTask;
    });

    await handleNotificationAction(householdPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(order).toEqual(["dismiss", "request"]);
  });
});

describe("todo buttons", () => {
  it("ticks the todo and drops its reminders once it is done", async () => {
    jest.mocked(tickTodo).mockImplementation(async () => undefined);
    jest.mocked(readCached).mockReturnValue({ data: [{ id: "t1", status: "DONE" }], offline: false, updatedAt: 1 });

    await handleNotificationAction(todoPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(tickTodo).toHaveBeenCalledWith("u1", "t1", expect.any(Function));
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("todo-start-t1");
  });

  it("keeps the reminders when ticking failed", async () => {
    jest.mocked(readCached).mockReturnValue({ data: [{ id: "t1", status: "OPEN" }], offline: false, updatedAt: 1 });

    await handleNotificationAction(todoPress(REMINDER_ACTIONS.done), { now: NOW });

    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it("snoozes for 15 minutes", async () => {
    await handleNotificationAction(todoPress(REMINDER_ACTIONS.inFifteenMinutes), { now: NOW });
    expect(snoozeOf("todos:t1")).toBe(new Date(2026, 11, 10, 15, 15).toISOString());
    expect(scheduled()[0]).toMatchObject({ identifier: "todo-snooze-t1" });
  });

  it("moves the todo to tomorrow, keeping the time of day", async () => {
    const todo = { id: "t1", priorityLane: "MAIN", reminderAt: null, startAt: new Date(2026, 11, 10, 14, 0).toISOString(), endAt: new Date(2026, 11, 10, 15, 0).toISOString(), status: "OPEN", title: "T" } as Todo;
    const moved = { ...todo, startAt: new Date(2026, 11, 11, 14, 0).toISOString() } as Todo;
    jest.mocked(readCached).mockReturnValue({ data: [todo], offline: false, updatedAt: 1 });
    jest.mocked(todosApi.update).mockResolvedValue(moved);

    await handleNotificationAction(todoPress(REMINDER_ACTIONS.tomorrow), { now: NOW });

    expect(todosApi.update).toHaveBeenCalledWith("token", "t1", expect.objectContaining({ startAt: expect.stringContaining("2026-12-11T14:00:00") }));
    expect(writeCached).toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("todo-start-t1");
  });

  it("puts the todo back when moving failed", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const todo = { id: "t1", priorityLane: "MAIN", reminderAt: null, startAt: null, endAt: null, status: "OPEN", title: "T" } as Todo;
    jest.mocked(readCached).mockReturnValue({ data: [todo], offline: false, updatedAt: 1 });
    jest.mocked(todosApi.update).mockRejectedValue(new Error("fail"));

    await handleNotificationAction(todoPress(REMINDER_ACTIONS.tomorrow), { now: NOW });

    const restore = jest.mocked(writeCached).mock.calls.at(-1)?.[1] as () => Todo[];
    expect(restore()).toEqual([todo]);
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});

describe("water 'Später'", () => {
  it("is stored with the other snoozes, so a new plan keeps it, and planned for 30 minutes", async () => {
    await handleNotificationAction(press("health-water", LATER_ACTION, { module: "health" }), { now: NOW });
    expect(snoozeOf("health:water")).toBe(new Date(2026, 11, 10, 15, 30).toISOString());
    expect(scheduled()[0]).toMatchObject({ identifier: "health-water-snooze" });
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});

describe("handling", () => {
  it("handles a press only once", async () => {
    const response = todoPress(REMINDER_ACTIONS.inFifteenMinutes);
    await handleNotificationAction(response, { now: NOW });
    await handleNotificationAction(response, { now: NOW });
    expect(scheduled()).toHaveLength(1);
  });

  it("ignores taps on the notification itself and unknown buttons", async () => {
    await handleNotificationAction(todoPress("expo.modules.notifications.actions.DEFAULT"), { now: NOW });
    await handleNotificationAction(press("other", REMINDER_ACTIONS.done, { itemId: "x" }), { now: NOW });
    expect(scheduled()).toEqual([]);
    expect(tickTodo).not.toHaveBeenCalled();
  });

  it("snoozes without the session or the cached data, which is what keeps it quick", async () => {
    const prepare = jest.fn();
    useAuthStore.setState({ user: null });
    await handleNotificationAction(todoPress(REMINDER_ACTIONS.inFifteenMinutes), { now: NOW, prepare });
    await handleNotificationAction(householdPress(REMINDER_ACTIONS.inOneHour), { now: NOW, prepare });
    expect(prepare).not.toHaveBeenCalled();
    expect(scheduled()).toHaveLength(2);
  });

  it("loads the session and data before done and tomorrow", async () => {
    const prepare = jest.fn().mockResolvedValue(undefined);
    jest.mocked(tickTodo).mockImplementation(async () => undefined);
    jest.mocked(readCached).mockReturnValue({ data: [{ id: "t1", status: "DONE" }], offline: false, updatedAt: 1 });
    await handleNotificationAction(todoPress(REMINDER_ACTIONS.done), { now: NOW, prepare });
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(tickTodo).toHaveBeenCalled();
  });

  it("brings the reminder back when the session cannot be loaded or nobody is signed in", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await handleNotificationAction(todoPress(REMINDER_ACTIONS.done), { now: NOW, prepare: jest.fn().mockRejectedValue(new Error("x")) });
    useAuthStore.setState({ user: null });
    await handleNotificationAction(todoPress(REMINDER_ACTIONS.tomorrow), { now: NOW });
    expect(tickTodo).not.toHaveBeenCalled();
    expect(scheduled().map((request) => request.identifier)).toEqual(["todo-snooze-t1", "todo-snooze-t1"]);
  });
});

describe("watchlist button", () => {
  const watchPress = (data: Record<string, string>) => press(WATCH_EPISODE_CATEGORY, REMINDER_ACTIONS.watched, { itemId: "w1", module: "watchlist", ...data });

  it("marks the announced episode as watched", async () => {
    jest.mocked(tickEpisode).mockImplementation(async () => undefined);

    await handleNotificationAction(watchPress({ episodeId: "e7" }), { now: NOW });

    expect(tickEpisode).toHaveBeenCalledWith("u1", "e7", expect.any(Function));
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalled();
  });

  it("does nothing without an episode in the notification", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);

    await handleNotificationAction(watchPress({}), { now: NOW });

    expect(tickEpisode).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
