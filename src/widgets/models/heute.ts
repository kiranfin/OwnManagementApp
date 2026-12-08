import { Birthday, HouseholdTask, TodayDashboard, Todo, TransitOverview } from "../../types";
import { birthdaysSoon } from "../../utils/birthdays";
import { formatClock } from "../../utils/todoDates";
import { isOverdue } from "../../utils/todoRange";
import { buildTransitView } from "./transit";
import { buildWeatherView, WeatherView } from "./weather";
import { countLine, nextTodo, overdueLabel, todayCounts, todayTodos } from "./todos";

export type TodoRowView = {
  id: string;
  /** "1 Tag drüber", "14:30" or a lane name, shown on the right of the 4x4 row. */
  right: { kind: "overdue" | "pill" | "time"; text: string; tone?: "amber" | "green" };
  /** Second line of the 4x2 row: the overdue wording, else the time or "Heute". */
  subtitle: string;
  title: string;
  overdue: boolean;
};

export type TileView = { kind: "birthday" | "household" | "transit"; title: string; value: string };

export type HeuteView = {
  /** Open todos of today and how many of them are overdue. */
  counts: { open: number; overdue: number };
  /** "4 offen, 1 drüber". */
  countText: string;
  /** Day of the month, the big number. */
  day: number;
  month: string;
  /** "4 offen, als Nächstes Zahnarzt 14:30" for the 4x1 layout. */
  next: string;
  rows: TodoRowView[];
  tiles: TileView[];
  weather: WeatherView | null;
  weekday: string;
};

const ROWS_KEPT = 8;

function rowView(todo: Todo, now: Date): TodoRowView {
  const overdue = isOverdue(todo, now);
  const timed = Boolean(todo.startAt) && !todo.allDay;
  const clock = timed && todo.startAt ? formatClock(todo.startAt) : "";
  const laneTag = todo.priorityLane === "SIDE" ? { text: "Side", tone: "amber" as const } : todo.priorityLane === "UNI_WORK" ? { text: "Uni", tone: "green" as const } : null;

  if (overdue) return { id: todo.id, overdue, right: { kind: "overdue", text: overdueLabel(todo, now) }, subtitle: overdueLabel(todo, now), title: todo.title };
  if (laneTag) return { id: todo.id, overdue, right: { kind: "pill", ...laneTag }, subtitle: `${laneTag.text}, ${clock || "heute"}`, title: todo.title };
  return { id: todo.id, overdue, right: { kind: "time", text: clock }, subtitle: clock || "Heute", title: todo.title };
}

function nextLine(open: number, next: Todo | null) {
  if (!next) return `${open} offen`;
  const time = next.startAt && !next.allDay ? ` ${formatClock(next.startAt)}` : "";
  return `${open} offen, als Nächstes ${next.title}${time}`;
}

function householdTile(household: TodayDashboard["household"] | undefined): TileView | null {
  if (!household) return null;
  const tasks: HouseholdTask[] = [...household.overdue, ...household.dueToday];
  const count = tasks.filter((task, index) => tasks.findIndex((other) => other.id === task.id) === index).length;
  return { kind: "household", title: "Haushalt", value: count ? `${count} fällig` : "Alles erledigt" };
}

function birthdayTile(birthdays: Birthday[] | undefined, now: Date): TileView | null {
  const soon = birthdaysSoon(birthdays ?? [], now);
  const person = soon.today[0] ?? soon.tomorrow[0];
  if (!person) return null;
  return { kind: "birthday", title: "Geburtstag", value: `${person.name}, ${soon.today[0] ? "heute" : "morgen"}` };
}

function transitTile(overview: TransitOverview | undefined, now: Date): TileView | null {
  const first = overview ? buildTransitView(overview, now)?.departures[0] : undefined;
  return first ? { kind: "transit", title: `${first.line}, ${first.name}`, value: first.clock } : null;
}

/** What the Heute widget shows, from todos, the dashboard, birthdays and departures. Missing parts are left out. */
export function buildHeuteView(
  data: { birthdays?: Birthday[]; dashboard?: TodayDashboard; todos?: Todo[]; transit?: TransitOverview },
  now: Date
): HeuteView {
  const todos = data.todos ?? [];
  const counts = todayCounts(todos, now);
  const forecast = data.dashboard?.integrations.weather;

  return {
    counts,
    countText: countLine(counts),
    day: now.getDate(),
    month: now.toLocaleDateString("de-DE", { month: "long" }),
    next: nextLine(counts.open, nextTodo(todos, now)),
    rows: todayTodos(todos, now).slice(0, ROWS_KEPT).map((todo) => rowView(todo, now)),
    tiles: [householdTile(data.dashboard?.household), transitTile(data.transit, now), birthdayTile(data.birthdays, now)].filter((tile): tile is TileView => tile !== null),
    weather: forecast ? buildWeatherView(forecast, "", now) : null,
    weekday: now.toLocaleDateString("de-DE", { weekday: "long" })
  };
}
