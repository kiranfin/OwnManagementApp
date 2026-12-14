import { Todo } from "../../types";
import { TODO_CATEGORY } from "../notificationKinds";
import { buildTodoRequests } from "./todoRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

const NOW = new Date(2026, 11, 10, 12, 0);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

function todo(id: string, patch: Partial<Todo> = {}): Todo {
  return {
    area: "PRIVATE",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: at(10, 15, 30),
    id,
    priorityLane: "UNI_WORK",
    reminderAt: at(10, 13, 30),
    startAt: at(10, 14),
    status: "OPEN",
    title: id,
    ...patch
  } as Todo;
}

const build = (todos: Todo[], snoozes: Record<string, string> = {}) => buildTodoRequests(todos, snoozes, NOW);

describe("buildTodoRequests", () => {
  it("adds how many subtasks are done", () => {
    const subtasks = [
      { done: true, id: "s1", position: 0, title: "Eins" },
      { done: false, id: "s2", position: 1, title: "Zwei" }
    ];

    expect(build([todo("a", { subtasks })])[0].content.body).toBe("Heute 14:00 bis 15:30 · Uni / Work · 1 von 2 erledigt");
    expect(build([todo("a", { subtasks: [] })])[0].content.body).toBe("Heute 14:00 bis 15:30 · Uni / Work");
  });

  it("says when and which lane in the body", () => {
    expect(build([todo("a")])[0].content.body).toBe("Heute 14:00 bis 15:30 · Uni / Work");
  });

  it("says 'Jetzt' when the reminder fires at the start", () => {
    expect(build([todo("a", { reminderAt: null, startAt: at(10, 14), endAt: null, priorityLane: "MAIN" })])[0].content.body).toBe("Jetzt · Haupt");
  });

  it("names tomorrow for a start on the next day", () => {
    expect(build([todo("a", { endAt: null, reminderAt: at(10, 20), startAt: at(11, 9) })])[0].content.body).toBe("Morgen 09:00 · Uni / Work");
  });

  it("gives the todo look, the todo category and the data an action needs", () => {
    const [request] = build([todo("a")]);
    expect(request.identifier).toBe("todo-start-a");
    expect(request.content.categoryIdentifier).toBe(TODO_CATEGORY);
    expect(request.content.subtitle).toBe("Todo");
    expect(request.content.data).toMatchObject({ androidSmallIcon: "ic_notification_todo", itemId: "a", module: "todos", startAt: at(10, 14) });
    expect(request.trigger).toMatchObject({ channelId: "todo-reminders" });
  });

  it("plans nothing for done todos, switched off reminders and moments in the past", () => {
    expect(build([todo("a", { status: "DONE" }), todo("b", { reminderEnabled: false }), todo("c", { reminderAt: at(10, 9) })])).toEqual([]);
  });

  it("replaces the reminder by the snooze, whose body counts from the snooze time", () => {
    const requests = build([todo("a")], { "todos:a": at(10, 13, 45) });
    expect(requests.map((request) => request.identifier)).toEqual(["todo-snooze-a"]);
    expect(requests[0].content.body).toBe("Heute 14:00 bis 15:30 · Uni / Work");
  });

  it("writes 'Seit' for a snooze after the start", () => {
    const requests = build([todo("a")], { "todos:a": at(10, 14, 20) });
    expect(requests[0].content.body).toBe("Seit 14:00 · Uni / Work");
  });

  it("drops a snooze of a todo that was moved to another time", () => {
    const requests = build([todo("a", { reminderAt: at(11, 13), startAt: at(11, 14), endAt: null })], { "todos:a": at(10, 13) });
    expect(requests.map((request) => request.identifier)).toEqual(["todo-start-a"]);
  });
});
