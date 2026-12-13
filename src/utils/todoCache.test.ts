import { Todo } from "../types";
import { applyCompletion, dropFollowUp, optimisticTodo, patchTodoSubtasks, splitCompletion } from "./todoCache";

describe("optimisticTodo", () => {
  it("uses the backend defaults for missing fields", () => {
    expect(optimisticTodo({ title: "Arzt" }, "temp-1")).toMatchObject({
      area: "PERSONAL",
      completedAt: null,
      id: "temp-1",
      priorityLane: "SIDE",
      reminderEnabled: true,
      startAt: null,
      status: "OPEN",
      title: "Arzt"
    });
  });

  it("keeps what the form sent", () => {
    const todo = optimisticTodo({ description: "Termin", priorityLane: "MAIN", reminderEnabled: false, startAt: "2026-12-11T14:00:00+01:00", title: "Arzt" }, "temp-2");
    expect(todo).toMatchObject({ description: "Termin", priorityLane: "MAIN", reminderEnabled: false, startAt: "2026-12-11T14:00:00+01:00" });
  });
});

describe("applyCompletion", () => {
  const todo = (id: string, status: "DONE" | "OPEN" = "OPEN"): Todo => ({ ...optimisticTodo({ title: id }, id), status });

  it("swaps the completed todo and adds the next occurrence once", () => {
    const list = [todo("a"), todo("b")];
    const done = todo("a", "DONE");
    const next = todo("a2");

    const result = applyCompletion(list, done, next);

    expect(result.map((entry) => entry.id)).toEqual(["a", "b", "a2"]);
    expect(result[0].status).toBe("DONE");
    expect(applyCompletion(result, done, next).map((entry) => entry.id)).toEqual(["a", "b", "a2"]);
  });

  it("only swaps the todo when there is no next occurrence", () => {
    expect(applyCompletion([todo("a")], todo("a", "DONE"), null).map((entry) => entry.status)).toEqual(["DONE"]);
  });

  it("splits the next field off the answer", () => {
    const { completed, next } = splitCompletion({ ...todo("a", "DONE"), next: todo("a2") });

    expect(completed).not.toHaveProperty("next");
    expect(next?.id).toBe("a2");
  });
});

describe("optimisticTodo repeat and subtasks", () => {
  it("shows the repeat rule and unchecked subtasks at once", () => {
    const created = optimisticTodo({ recurrenceType: "DAILY", subtasks: ["Eins", "Zwei"], title: "Pillen" }, "temp-3");

    expect(created).toMatchObject({ recurrenceType: "DAILY", recurrenceWeekdays: [] });
    expect(created.subtasks?.map((subtask) => [subtask.title, subtask.done, subtask.position])).toEqual([["Eins", false, 0], ["Zwei", false, 1]]);
  });
});

describe("dropFollowUp", () => {
  const occurrence = (id: string, day: number, status: "DONE" | "OPEN" = "OPEN"): Todo => ({
    ...optimisticTodo({ startAt: `2026-12-${day}T09:00:00+01:00`, title: "Serie" }, id),
    seriesId: "s1",
    status
  });

  it("removes the open occurrence after the reopened one", () => {
    const reopened = occurrence("a", 14);
    const list = [reopened, occurrence("b", 21), occurrence("older", 7, "DONE")];

    expect(dropFollowUp(list, reopened).map((entry) => entry.id)).toEqual(["a", "older"]);
  });

  it("leaves other series and todos without a series alone", () => {
    const reopened = occurrence("a", 14);
    const other = { ...occurrence("x", 21), seriesId: "s2" };

    expect(dropFollowUp([reopened, other], reopened)).toHaveLength(2);
    expect(dropFollowUp([other], { ...reopened, seriesId: null })).toHaveLength(1);
  });
});

describe("patchTodoSubtasks", () => {
  it("changes only the named todo", () => {
    const a = optimisticTodo({ subtasks: ["Eins"], title: "A" }, "a");
    const b = optimisticTodo({ title: "B" }, "b");

    const result = patchTodoSubtasks([a, b], "a", (subtasks) => [...subtasks, { done: false, id: "n", position: 1, title: "Zwei" }]);

    expect(result[0].subtasks).toHaveLength(2);
    expect(result[1]).toBe(b);
  });
});
