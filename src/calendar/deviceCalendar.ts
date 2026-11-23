import * as Calendar from "expo-calendar";
import { Platform } from "react-native";
import { PriorityLane, Todo } from "../types";
import { isMultiDay } from "../utils/todoRange";

/**
 * One-way sync: OwnManagement todos -> device calendar (Samsung Calendar reads the Android calendar provider).
 *
 * - One local calendar per lane, so every lane gets its own colour in Samsung Calendar.
 * - Only OPEN todos with a start date are written; done / deleted / moved-out todos are removed again.
 * - Events never get alarms: reminders come exclusively from the app's own notifications.
 * - Events are matched to todos through a marker line in the notes, so no local id map is needed.
 */

const CALENDAR_SOURCE_NAME = "OwnManagement";
const MARKER_PREFIX = "OwnManagement-ID:";
const DEVICE_ID_PREFIX = "device:";
const DEFAULT_DURATION_MS = 30 * 60_000;
const PAST_WINDOW_DAYS = 90;
const FUTURE_WINDOW_DAYS = 730;
const DAY_MS = 86_400_000;

const LANE_TITLES: Record<PriorityLane, string> = {
  MAIN: "OwnManagement · Haupt",
  SIDE: "OwnManagement · Side",
  UNI_WORK: "OwnManagement · Uni / Work"
};

export type LaneColors = Record<PriorityLane, string>;

type DesiredEvent = {
  endDate: Date;
  lane: PriorityLane;
  notes: string;
  startDate: Date;
  title: string;
};

export const calendarSyncSupported = Platform.OS === "android";

export async function getCalendarAccess() {
  if (!calendarSyncSupported) return false;
  const permission = await Calendar.getCalendarPermissionsAsync();
  return permission.granted;
}

export async function requestCalendarAccess() {
  if (!calendarSyncSupported) return false;
  const permission = await Calendar.requestCalendarPermissionsAsync();
  return permission.granted;
}

function markerFor(todoId: string) {
  return `${MARKER_PREFIX}${todoId}`;
}

function todoIdFromNotes(notes: string | undefined | null) {
  const match = notes?.match(new RegExp(`${MARKER_PREFIX}(\\S+)`));
  return match ? match[1] : null;
}

function buildNotes(todo: Todo) {
  return [todo.description?.trim(), markerFor(todo.id)].filter(Boolean).join("\n\n");
}

function toDesiredEvent(todo: Todo, now: Date): DesiredEvent | null {
  if (todo.status !== "OPEN" || !todo.startAt) return null;

  const startDate = new Date(todo.startAt);
  if (Number.isNaN(startDate.getTime())) return null;
  if (startDate.getTime() < now.getTime() - PAST_WINDOW_DAYS * DAY_MS) return null;
  if (startDate.getTime() > now.getTime() + FUTURE_WINDOW_DAYS * DAY_MS) return null;

  const end = todo.endAt ? new Date(todo.endAt) : null;
  const endDate = end && !Number.isNaN(end.getTime()) && end > startDate ? end : new Date(startDate.getTime() + DEFAULT_DURATION_MS);

  return { endDate, lane: todo.priorityLane, notes: buildNotes(todo), startDate, title: todo.title };
}

/** Finds or creates the three lane calendars and keeps their colours up to date. */
async function ensureLaneCalendars(laneColors: LaneColors) {
  const existing = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const ids = {} as Record<PriorityLane, string>;

  for (const lane of Object.keys(LANE_TITLES) as PriorityLane[]) {
    const title = LANE_TITLES[lane];
    const found = existing.find((calendar) => calendar.title === title && calendar.source?.name === CALENDAR_SOURCE_NAME);

    if (found) {
      ids[lane] = found.id;
      // Android treats the calendar colour as read-only after creation (expo-calendar warns and ignores it),
      // so only iOS gets the colour update; on Android we just make sure the calendar stays synced/visible.
      const details: Partial<Calendar.Calendar> =
        Platform.OS === "ios" ? { color: laneColors[lane], isSynced: true, isVisible: true } : { isSynced: true, isVisible: true };
      await Calendar.updateCalendarAsync(found.id, details).catch(() => undefined);
      continue;
    }

    const id = await Calendar.createCalendarAsync({
      accessLevel: Calendar.CalendarAccessLevel.OWNER,
      color: laneColors[lane],
      name: `ownmanagement-${lane.toLowerCase()}`,
      ownerAccount: CALENDAR_SOURCE_NAME,
      source: { isLocalAccount: true, name: CALENDAR_SOURCE_NAME, type: Calendar.SourceType.LOCAL },
      title
    });
    // Samsung Calendar hides calendars that are not marked as synced/visible.
    await Calendar.updateCalendarAsync(id, { isSynced: true, isVisible: true }).catch(() => undefined);
    ids[lane] = id;
  }

  return ids;
}

export async function syncTodosToCalendar(todos: Todo[], laneColors: LaneColors) {
  if (!(await getCalendarAccess())) return;

  const now = new Date();
  const calendarIds = await ensureLaneCalendars(laneColors);
  const allIds = Object.values(calendarIds);

  const desired = new Map<string, DesiredEvent>();
  for (const todo of todos) {
    const event = toDesiredEvent(todo, now);
    if (event) desired.set(todo.id, event);
  }

  const windowStart = new Date(now.getTime() - PAST_WINDOW_DAYS * DAY_MS);
  const windowEnd = new Date(now.getTime() + (FUTURE_WINDOW_DAYS + 1) * DAY_MS);
  const existing = await Calendar.getEventsAsync(allIds, windowStart, windowEnd);

  const handled = new Set<string>();
  for (const event of existing) {
    const todoId = todoIdFromNotes(event.notes);
    // Events the user added by hand to these calendars are left alone.
    if (!todoId) continue;

    const wanted = desired.get(todoId);
    if (!wanted || handled.has(todoId)) {
      await Calendar.deleteEventAsync(event.id).catch(() => undefined);
      continue;
    }

    if (event.calendarId !== calendarIds[wanted.lane]) {
      await Calendar.deleteEventAsync(event.id).catch(() => undefined);
      continue; // re-created below because it is not marked as handled
    }

    handled.add(todoId);

    const unchanged =
      event.title === wanted.title &&
      (event.notes ?? "") === wanted.notes &&
      new Date(event.startDate).getTime() === wanted.startDate.getTime() &&
      new Date(event.endDate).getTime() === wanted.endDate.getTime();
    if (unchanged) continue;

    await Calendar.updateEventAsync(event.id, {
      alarms: [],
      endDate: wanted.endDate,
      notes: wanted.notes,
      startDate: wanted.startDate,
      title: wanted.title
    });
  }

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (const [todoId, wanted] of desired) {
    if (handled.has(todoId)) continue;
    await Calendar.createEventAsync(calendarIds[wanted.lane], {
      alarms: [],
      allDay: false,
      endDate: wanted.endDate,
      notes: wanted.notes,
      startDate: wanted.startDate,
      timeZone,
      title: wanted.title
    });
  }
}

const IMPORT_FUTURE_DAYS = 60;

function utcDayToLocal(value: string | Date) {
  const date = new Date(value);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Reverse direction: device calendar (Samsung Calendar) -> read-only todo entries.
 *
 * - Nothing is stored in the backend, the entries only live in memory next to the real todos. An entry can be
 *   taken over as a real todo; useTodos then hides it through the todo's externalKey.
 * - OwnManagement's own lane calendars are skipped, so synced todos never come back as duplicates.
 * - Hidden calendars and cancelled events are skipped. All-day events only count when they span several days,
 *   so holidays and birthdays stay out.
 * - Only today and the next 60 days are read (plus ranges that started earlier and still run); past events
 *   are not turned into overdue todos.
 */
export async function fetchDeviceCalendarTodos(): Promise<Todo[]> {
  if (!(await getCalendarAccess())) return [];

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const ids = calendars
    .filter((calendar) => calendar.source?.name !== CALENDAR_SOURCE_NAME && calendar.isVisible !== false)
    .map((calendar) => calendar.id);
  if (ids.length === 0) return [];

  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + IMPORT_FUTURE_DAYS * DAY_MS);
  const events = await Calendar.getEventsAsync(ids, from, to);

  return events.flatMap((event): Todo[] => {
    if (event.status === Calendar.EventStatus.CANCELED || todoIdFromNotes(event.notes)) return [];

    // Android stores all-day events as UTC midnights, so they are turned into local days first.
    const allDay = Boolean(event.allDay);
    const start = allDay ? utcDayToLocal(event.startDate) : new Date(event.startDate);
    if (Number.isNaN(start.getTime())) return [];
    const parsedEnd = allDay ? utcDayToLocal(event.endDate) : new Date(event.endDate);
    const end = !Number.isNaN(parsedEnd.getTime()) && parsedEnd > start ? parsedEnd : null;

    // Single all-day events (holidays, birthdays) are skipped; all-day ranges over several days are kept.
    if (allDay && !isMultiDay({ endAt: end?.toISOString() ?? null, startAt: start.toISOString() })) return [];

    // Recurring events share one id across all instances, so their key also carries the start of the instance.
    // Single events keep just the id, so moving them in Samsung Calendar does not bring a taken over event back.
    const externalKey = event.recurrenceRule ? `${event.id}:${start.getTime()}` : event.id;

    return [
      {
        allDay: allDay || undefined,
        area: "PERSONAL",
        calendarEnabled: false,
        category: null,
        completedAt: null,
        description: event.notes?.trim() || null,
        endAt: end ? end.toISOString() : null,
        externalKey,
        id: `${DEVICE_ID_PREFIX}${event.id}:${start.getTime()}`,
        priorityLane: "MAIN",
        reminderAt: null,
        source: "samsung",
        startAt: start.toISOString(),
        status: "OPEN",
        title: event.title?.trim() || "Ohne Titel"
      }
    ];
  });
}

/** Removes the OwnManagement calendars (and with them all synced events) from the device. */
export async function removeSyncedCalendars() {
  if (!(await getCalendarAccess())) return;

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const own = calendars.filter((calendar) => calendar.source?.name === CALENDAR_SOURCE_NAME && calendar.title.startsWith("OwnManagement ·"));
  await Promise.all(own.map((calendar) => Calendar.deleteCalendarAsync(calendar.id).catch(() => undefined)));
}
