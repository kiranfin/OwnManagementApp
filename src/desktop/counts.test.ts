import { HouseholdTask, ShoppingList, Todo } from "../types";
import { LecturesView } from "../types/lectures";
import { sidebarCounts } from "./counts";

// Wednesday, 9 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 9, 10, 0);
const at = (day: number) => new Date(2026, 11, day, 12, 0).toISOString();

const todo = (fields: Partial<Todo>) => ({ endAt: null, startAt: null, status: "OPEN", ...fields }) as Todo;
const task = (nextDueAt: string, assignee: HouseholdTask["assignee"] = null) => ({ assignee, lastCompletedAt: null, nextDueAt }) as HouseholdTask;

it("counts the open todos that are due today or earlier", () => {
  const todos = [todo({ startAt: at(8) }), todo({ startAt: at(9) }), todo({ startAt: at(10) }), todo({}), todo({ startAt: at(8), status: "DONE" }), todo({ source: "samsung", startAt: at(8) })];

  expect(sidebarCounts({ todos }, NOW).todos).toBe(2);
});

it("counts the submissions of the next seven days", () => {
  const todos = [todo({ endAt: at(16), uniCourseId: "c" }), todo({ endAt: at(17), uniCourseId: "c" }), todo({ endAt: at(10) })];

  expect(sidebarCounts({ todos }, NOW).uni).toBe(1);
});

it("counts the own routines that are due and the unticked shopping entries", () => {
  const tasks = [task(at(8)), task(at(20)), task(at(8), { id: "other" } as HouseholdTask["assignee"])];
  const lists = [{ items: [{ checked: false }, { checked: true }] }, { items: [{ checked: false }] }] as ShoppingList[];

  expect(sidebarCounts({ lists, tasks, userId: "me" }, NOW)).toMatchObject({ household: 1, shopping: 2 });
});

it("shows nothing for lectures without a reading state", () => {
  const lectures: LecturesView = { connection: null, courses: [], subjects: [] };

  expect(sidebarCounts({ lectures }, NOW)).toEqual({ household: 0, lectures: 0, shopping: 0, todos: 0, uni: 0 });
});
