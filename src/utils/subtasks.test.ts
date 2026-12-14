import { TodoSubtask } from "../types";
import { moveSubtask, orderSubtasks, patchSubtask, subtaskCountLabel, subtaskProgress, subtaskSummary, subtasksOf } from "./subtasks";

const subtask = (id: string, position: number, done = false): TodoSubtask => ({ done, id, position, title: `Teil ${id}` });
const list = [subtask("a", 0, true), subtask("b", 1), subtask("c", 2)];

describe("subtask progress", () => {
  it("counts done and total", () => {
    expect(subtaskProgress({ subtasks: list })).toEqual({ done: 1, total: 3 });
    expect(subtaskCountLabel({ subtasks: list })).toBe("1/3");
    expect(subtaskSummary({ subtasks: list })).toBe("1 von 3 erledigt");
  });

  it("is null without subtasks, also for old caches", () => {
    expect(subtaskProgress({})).toBeNull();
    expect(subtaskCountLabel({ subtasks: [] })).toBeNull();
    expect(subtaskSummary({})).toBeNull();
    expect(subtasksOf({})).toEqual([]);
  });
});

describe("patchSubtask", () => {
  it("changes only the named subtask", () => {
    const result = patchSubtask(list, "b", { done: true, title: "Neu" });

    expect(result[1]).toMatchObject({ done: true, title: "Neu" });
    expect(result[0]).toBe(list[0]);
  });
});

describe("moveSubtask", () => {
  it("swaps with the neighbour and renumbers the positions", () => {
    const result = moveSubtask(list, "b", -1);

    expect(result.map((entry) => entry.id)).toEqual(["b", "a", "c"]);
    expect(result.map((entry) => entry.position)).toEqual([0, 1, 2]);
  });

  it("does nothing at the ends or for an unknown id", () => {
    expect(moveSubtask(list, "a", -1)).toBe(list);
    expect(moveSubtask(list, "c", 1)).toBe(list);
    expect(moveSubtask(list, "x", 1)).toBe(list);
  });
});

describe("orderSubtasks", () => {
  it("sorts by position without touching the input", () => {
    const shuffled = [subtask("c", 2), subtask("a", 0)];

    expect(orderSubtasks(shuffled).map((entry) => entry.id)).toEqual(["a", "c"]);
    expect(shuffled[0].id).toBe("c");
  });
});
