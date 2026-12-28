import { GlassWater, ListTodo, LucideIcon, NotebookText, Settings, Sun } from "../components/ui/icons";
import type { TagTone } from "../components/ui/Tag";
import type { Todo } from "../types";
import { formatShortDate } from "../utils/todoDates";
import { HOME_ROUTE, SETTINGS_ROUTE, sidebarModules } from "./routes";

/** How many entries a group shows, with a typed query and without. */
const MAX_PLACES = { idle: 4, typed: 6 };
const MAX_TODOS = { idle: 3, typed: 6 };
/** The glass the quick action logs, like the app shortcut of the phone. */
const GLASS_ML = 250;

/** What choosing an entry does. */
export type SearchTarget =
  | { command: "newNote" | "newTodo"; type: "command" }
  | { params?: object; route: string; type: "open" }
  | { todoId: string; type: "todo" };

export type SearchEntry = { hint?: string; icon: LucideIcon; id: string; label: string; target: SearchTarget; tone?: TagTone };
export type SearchGroup = { entries: SearchEntry[]; title: string };

type SearchSources = { hidden: string[]; todos: Todo[] };

function actions(hidden: string[]): SearchEntry[] {
  const water: SearchEntry = { icon: GlassWater, id: "water", label: `${GLASS_ML} ml Wasser eintragen`, target: { params: { add: GLASS_ML }, route: "Water", type: "open" } };

  return [
    { hint: "Strg N", icon: ListTodo, id: "newTodo", label: "Neues Todo", target: { command: "newTodo", type: "command" } },
    { hint: "Strg Umschalt N", icon: NotebookText, id: "newNote", label: "Neue Notiz", target: { command: "newNote", type: "command" } },
    ...(hidden.includes("health") ? [] : [water])
  ];
}

/** Heute, the modules in the order of the sidebar and the settings. The first four carry their shortcut. */
function places(hidden: string[]): SearchEntry[] {
  const moduleEntries = sidebarModules(hidden).map(
    (module): SearchEntry => ({ icon: module.icon, id: module.id, label: module.label, target: { route: module.route, type: "open" }, tone: module.tone })
  );
  const start: SearchEntry = { icon: Sun, id: "today", label: "Heute", target: { route: HOME_ROUTE, type: "open" } };

  return [
    ...[start, ...moduleEntries].map((entry, index) => (index < 4 ? { ...entry, hint: `Strg ${index + 1}` } : entry)),
    { hint: "Strg Komma", icon: Settings, id: "settings", label: "Einstellungen", target: { route: SETTINGS_ROUTE, type: "open" } }
  ];
}

const dueOf = (todo: Todo) => todo.endAt ?? todo.startAt;

/** Open todos, the ones due first at the top and those without a day at the end. Calendar entries and matches are left out. */
function openTodos(todos: Todo[]): SearchEntry[] {
  const open = todos.filter((todo) => !todo.source && todo.status !== "DONE" && todo.status !== "ARCHIVED");
  const time = (todo: Todo) => {
    const due = dueOf(todo);
    return due ? new Date(due).getTime() : Number.MAX_SAFE_INTEGER;
  };

  return [...open]
    .sort((a, b) => time(a) - time(b))
    .map((todo) => {
      const due = dueOf(todo);
      return { hint: due ? formatShortDate(due) : undefined, icon: ListTodo, id: todo.id, label: todo.title, target: { todoId: todo.id, type: "todo" } };
    });
}

/** What the search shows for `query`: actions, places and todos whose name contains it. Empty groups are left out. */
export function searchGroups(query: string, { hidden, todos }: SearchSources): SearchGroup[] {
  const needle = query.trim().toLocaleLowerCase("de-DE");
  const size = needle ? "typed" : "idle";
  const matching = (entries: SearchEntry[]) => entries.filter((entry) => entry.label.toLocaleLowerCase("de-DE").includes(needle));

  return [
    { entries: matching(actions(hidden)), title: "Aktionen" },
    { entries: matching(places(hidden)).slice(0, MAX_PLACES[size]), title: "Gehe zu" },
    { entries: matching(openTodos(todos)).slice(0, MAX_TODOS[size]), title: needle ? "Todos" : "Nächste Todos" }
  ].filter((group) => group.entries.length > 0);
}
