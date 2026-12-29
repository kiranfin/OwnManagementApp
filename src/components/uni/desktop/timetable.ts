/** One entry of the timetable with its column among the ones that run at the same time. */
export type Placed<T> = { entry: T; lane: number; lanes: number };

type Timed = { endAt: string; startAt: string };

const DEFAULT_FIRST_HOUR = 8;
const DEFAULT_LAST_HOUR = 18;

const hourOf = (value: string) => {
  const date = new Date(value);
  return date.getHours() + date.getMinutes() / 60;
};

/** Where an entry sits on the day, in hours. One that runs past midnight ends at 24. */
export function dayHours({ endAt, startAt }: Timed): { from: number; to: number } {
  const from = hourOf(startAt);
  const to = hourOf(endAt);
  return { from, to: to > from ? to : 24 };
}

/** The hours the grid shows: 8 to 18, wider when a date starts earlier or ends later. */
export function hourRange(events: Timed[]): { first: number; last: number } {
  const hours = events.map(dayHours);
  return {
    first: Math.min(DEFAULT_FIRST_HOUR, ...hours.map(({ from }) => Math.floor(from))),
    last: Math.max(DEFAULT_LAST_HOUR, ...hours.map(({ to }) => Math.ceil(to)))
  };
}

/** Puts dates of one day that overlap beside each other. Entries that touch nothing keep the full width. */
export function placeDay<T extends Timed>(entries: T[]): Placed<T>[] {
  const sorted = [...entries].sort((a, b) => dayHours(a).from - dayHours(b).from);
  const placed: Placed<T>[] = [];
  let group: Placed<T>[] = [];
  let ends: number[] = [];

  const close = () => {
    for (const item of group) item.lanes = ends.length;
    group = [];
    ends = [];
  };

  for (const entry of sorted) {
    const { from, to } = dayHours(entry);
    if (group.length && from >= Math.max(...ends)) close();
    const free = ends.findIndex((end) => end <= from);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = to;
    const item = { entry, lane, lanes: 1 };
    group.push(item);
    placed.push(item);
  }
  close();

  return placed;
}
