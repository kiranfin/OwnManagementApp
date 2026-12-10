import { optimisticTodo } from "./todoCache";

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
