import { Todo } from "../../types";
import { groupTodos } from "./todoGroups";

// Wednesday, 9 December 2026.
const NOW = new Date(2026, 11, 9, 10, 0);
const todo = (id: string, start: Date | null) => ({ endAt: null, id, startAt: start?.toISOString() ?? null, title: id }) as Todo;

describe("groupTodos", () => {
  it("sorts todos into the day groups and drops empty ones", () => {
    const groups = groupTodos(
      [
        todo("none", null),
        todo("later", new Date(2026, 11, 20, 9)),
        todo("week", new Date(2026, 11, 12, 9)),
        todo("tomorrow", new Date(2026, 11, 10, 9)),
        todo("today-late", new Date(2026, 11, 9, 18)),
        todo("today-early", new Date(2026, 11, 9, 8)),
        todo("overdue", new Date(2026, 11, 7, 9))
      ],
      NOW
    );

    expect(groups.map((group) => [group.label, group.todos.map((entry) => entry.id)])).toEqual([
      ["Überfällig", ["overdue"]],
      ["Heute", ["today-early", "today-late"]],
      ["Morgen", ["tomorrow"]],
      ["Diese Woche", ["week"]],
      ["Später", ["later"]],
      ["Ohne Datum", ["none"]]
    ]);
  });

  it("keeps a todo over several days in Heute while it runs", () => {
    const running = { ...todo("trip", new Date(2026, 11, 7, 9)), endAt: new Date(2026, 11, 11, 18).toISOString() };

    expect(groupTodos([running], NOW).map((group) => group.key)).toEqual(["today"]);
  });
});

describe("played matches", () => {
  const match = (id: string, start: Date) => ({ ...todo(id, start), source: "tischtennis" }) as Todo;

  it("never land in Überfällig, today's and coming ones stay", () => {
    const groups = groupTodos([match("played", new Date(2026, 11, 8, 19, 0)), match("tonight", new Date(2026, 11, 9, 19, 0))], NOW);

    expect(groups.map((group) => [group.key, group.todos.map((entry) => entry.id)])).toEqual([["today", ["tonight"]]]);
  });
});
