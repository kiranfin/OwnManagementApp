import { Todo } from "../types";

/** A device calendar entry the user does not want to see. */
export type IgnoredEvent = {
  allDay?: boolean;
  endAt: string | null;
  /** The entry's externalKey, or only its event id when the whole series is ignored. */
  key: string;
  series: boolean;
  startAt: string | null;
  title: string;
};

/** The external key of a recurring event is `<eventId>:<start of the instance>`, of a single event just `<eventId>`. */
const seriesKeyOf = (externalKey: string) => externalKey.split(":")[0];

export const isRecurringEntry = (todo: Pick<Todo, "externalKey">): boolean => Boolean(todo.externalKey?.includes(":"));

/** What to remember about a calendar entry: this one date, or with `series` every date of it. */
export function toIgnoredEvent(todo: Todo, series: boolean): IgnoredEvent | null {
  if (!todo.externalKey) return null;
  return {
    allDay: todo.allDay,
    endAt: todo.endAt,
    key: series ? seriesKeyOf(todo.externalKey) : todo.externalKey,
    series,
    startAt: todo.startAt,
    title: todo.title
  };
}

/** Drops the calendar entries that are ignored, on their own or as part of their series. */
export function withoutIgnored(entries: Todo[], ignored: IgnoredEvent[]): Todo[] {
  if (ignored.length === 0) return entries;
  const single = new Set(ignored.filter((event) => !event.series).map((event) => event.key));
  const series = new Set(ignored.filter((event) => event.series).map((event) => event.key));
  return entries.filter(({ externalKey }) => !externalKey || (!single.has(externalKey) && !series.has(seriesKeyOf(externalKey))));
}
