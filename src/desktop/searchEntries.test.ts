import type { Todo } from "../types";
import { searchGroups } from "./searchEntries";

const todo = (id: string, title: string, extra: Partial<Todo> = {}) => ({ endAt: null, id, startAt: null, status: "OPEN", title, ...extra }) as Todo;

const labels = (groups: ReturnType<typeof searchGroups>, title: string) => groups.find((group) => group.title === title)?.entries.map((entry) => entry.label);

describe("search of the Windows app", () => {
  it("shows actions, the first places with their shortcuts and the next todos", () => {
    const todos = [todo("a", "Ohne Tag"), todo("b", "Morgen", { startAt: "2026-05-02T09:00:00Z" }), todo("c", "Heute", { startAt: "2026-05-01T09:00:00Z" })];
    const groups = searchGroups("", { hidden: [], todos });

    expect(labels(groups, "Aktionen")).toEqual(["Neues Todo", "Neue Notiz", "250 ml Wasser eintragen"]);
    expect(groups[1].entries.map((entry) => entry.hint)).toEqual(["Strg 1", "Strg 2", "Strg 3", "Strg 4"]);
    expect(labels(groups, "Nächste Todos")).toEqual(["Heute", "Morgen", "Ohne Tag"]);
  });

  it("finds by any part of the name and ignores case", () => {
    const groups = searchGroups("ein", { hidden: [], todos: [todo("a", "Wäsche"), todo("b", "Einkaufen gehen")] });

    expect(labels(groups, "Gehe zu")).toContain("Einkauf");
    expect(labels(groups, "Todos")).toEqual(["Einkaufen gehen"]);
  });

  it("leaves out hidden modules, done todos and calendar entries", () => {
    const todos = [todo("a", "Alt", { status: "DONE" }), todo("b", "Alt Termin", { source: "tischtennis" })];
    const groups = searchGroups("", { hidden: ["health", "todos"], todos });

    expect(labels(groups, "Aktionen")).not.toContain("250 ml Wasser eintragen");
    expect(labels(groups, "Gehe zu")).not.toContain("Todos");
    expect(labels(groups, "Nächste Todos")).toBeUndefined();
  });

  it("has no groups for something unknown", () => {
    expect(searchGroups("xyzzy", { hidden: [], todos: [] })).toEqual([]);
  });
});
