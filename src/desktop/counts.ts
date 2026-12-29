import { householdDueState } from "../components/household/householdTask";
import { HouseholdTask, ShoppingList, Todo } from "../types";
import { LecturesView } from "../types/lectures";
import { datedEntries, lectureTotals } from "../utils/lectures";
import { isForMe } from "../utils/people";
import { dayDiff } from "../utils/todoDates";
import { deadlineDue, isUniDeadline } from "../utils/uniDeadlines";

const DUE_KINDS = ["overdue", "due"];

/** A submission counts in the sidebar from this many days before it is due. */
const UNI_SOON_DAYS = 7;

const isOpen = (todo: Todo) => todo.status !== "DONE" && todo.status !== "ARCHIVED";

/** Open todos due today or earlier. Calendar entries and matches are not todos to tick off. */
function dueTodos(todos: Todo[], now: Date) {
  return todos.filter((todo) => {
    const due = todo.endAt ?? todo.startAt;
    return !todo.source && isOpen(todo) && due !== null && dayDiff(due, now) <= 0;
  }).length;
}

function soonDeadlines(todos: Todo[], now: Date) {
  return todos.filter((todo) => {
    const due = deadlineDue(todo);
    return isUniDeadline(todo) && isOpen(todo) && due !== null && dayDiff(due, now) <= UNI_SOON_DAYS;
  }).length;
}

/** Lectures that are over and unread. Without a reading state from the phone there is no number. */
function openLectures(view: LecturesView, now: Date) {
  return view.connection?.hasProgress ? lectureTotals(datedEntries(view.subjects, now), now).open : 0;
}

export type CountSources = {
  lectures?: LecturesView;
  lists?: ShoppingList[];
  tasks?: HouseholdTask[];
  todos?: Todo[];
  userId?: string;
};

/** The numbers next to the sidebar entries, by module id. Data that is not there yet counts as nothing. */
export function sidebarCounts({ lectures, lists, tasks, todos, userId }: CountSources, now = new Date()): Record<string, number> {
  return {
    household: tasks?.filter((task) => isForMe(task, userId) && DUE_KINDS.includes(householdDueState(task, now).kind)).length ?? 0,
    lectures: lectures ? openLectures(lectures, now) : 0,
    shopping: lists?.reduce((sum, list) => sum + list.items.filter((item) => !item.checked).length, 0) ?? 0,
    todos: todos ? dueTodos(todos, now) : 0,
    uni: todos ? soonDeadlines(todos, now) : 0
  };
}
