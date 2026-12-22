/**
 * What counts as open in the Vorlesungen module. Pure and with `now` passed in: the answer of the backend is kept on the
 * device, so anything that depends on the clock is worked out here.
 */

import { Lecture, LectureSlot, LectureSubject } from "../types";
import { addDays, startOfDay } from "./todoDates";
import { startOfWeek } from "./uni";

/** `missing`: the date is over, but Study has nothing to read for it yet. It counts as open. */
export type SlotState = "missing" | "open" | "read" | "upcoming";

/** A date of a subject with what it means right now. */
export type LectureEntry = { key: string; slot: LectureSlot; state: SlotState; subject: LectureSubject };

export type LectureWeek = {
  entries: LectureEntry[];
  isCurrent: boolean;
  /** Open and missing ones. */
  openCount: number;
  /** Monday 00:00. */
  start: Date;
  upcomingCount: number;
};

export type LectureTotals = { earlier: number; minutes: number; open: number; thisWeek: number };

/** A subject with lectures that belong to no week. */
export type UndatedSubject = { leftover: boolean; read: number; subject: LectureSubject; total: number };

/** A date without a time is over once its day is over. */
function isOver({ endAt, startAt }: LectureSlot, now: Date) {
  return (endAt ? new Date(endAt) : addDays(startOfDay(startAt), 1)) <= now;
}

/** A lecture that was read stays read, also when its date lies ahead. */
export function slotState(slot: LectureSlot, now: Date): SlotState {
  if (slot.lecture?.readAt) return "read";
  if (!isOver(slot, now)) return "upcoming";
  return slot.lecture?.readingMinutes ? "open" : "missing";
}

export const isOpenState = (state: SlotState) => state === "open" || state === "missing";

/** What is left to read, as Study counts it. 0 while there is no summary. */
export function minutesLeft({ position, readingMinutes }: Lecture): number {
  if (!readingMinutes) return 0;
  return Math.max(1, Math.ceil(readingMinutes * (1 - position)));
}

/** Every date of the subjects that are listed by week, oldest first. */
export function datedEntries(subjects: LectureSubject[], now: Date): LectureEntry[] {
  return subjects
    .flatMap((subject) => subject.slots.map((slot) => ({ key: `${subject.id}:${slot.key}`, slot, state: slotState(slot, now), subject })))
    .sort((a, b) => Date.parse(a.slot.startAt) - Date.parse(b.slot.startAt));
}

export function lectureTotals(entries: LectureEntry[], now: Date): LectureTotals {
  const monday = startOfWeek(now);
  const open = entries.filter((entry) => isOpenState(entry.state));
  const thisWeek = open.filter((entry) => new Date(entry.slot.startAt) >= monday).length;
  const minutes = open.reduce((sum, { slot, state }) => sum + (state === "open" && slot.lecture ? minutesLeft(slot.lecture) : 0), 0);

  return { earlier: open.length - thisWeek, minutes, open: open.length, thisWeek };
}

/**
 * The weeks up to this one that have a date, oldest first. A later week only shows up when something in it is read
 * already.
 */
export function lectureWeeks(entries: LectureEntry[], now: Date): LectureWeek[] {
  const current = startOfWeek(now).getTime();
  const byWeek = new Map<number, LectureEntry[]>();

  for (const entry of entries) {
    const start = startOfWeek(entry.slot.startAt).getTime();
    if (start > current && entry.state !== "read") continue;
    byWeek.set(start, [...(byWeek.get(start) ?? []), entry]);
  }

  return [...byWeek]
    .sort(([a], [b]) => a - b)
    .map(([start, ofWeek]) => ({
      entries: ofWeek,
      isCurrent: start === current,
      openCount: ofWeek.filter((entry) => isOpenState(entry.state)).length,
      start: new Date(start),
      upcomingCount: ofWeek.filter((entry) => entry.state === "upcoming").length
    }));
}

/** The week that is open when the page appears: this one, else the newest with something to read. */
export function firstOpenWeek(weeks: LectureWeek[]): number | null {
  const week = weeks.find((entry) => entry.isCurrent) ?? [...weeks].reverse().find((entry) => entry.openCount > 0);
  return week?.start.getTime() ?? null;
}

/** Subjects with lectures outside the weeks: all of an undated one, else the ones no date was left for. */
export function undatedSubjects(subjects: LectureSubject[]): UndatedSubject[] {
  return subjects
    .filter((subject) => subject.undated.length > 0)
    .map((subject) => ({
      leftover: subject.mode === "DATES",
      read: subject.undated.filter((lecture) => lecture.readAt).length,
      subject,
      total: subject.undated.length
    }));
}

/** A lecture with the date it sits on. `uid` is the C@MPUS date, null without one. */
export type PlacedLecture = { lecture: Lecture; startAt: string | null; uid: string | null };

/** Every lecture of a subject by number, for moving them through the dates. */
export function placedLectures({ slots, undated }: LectureSubject): PlacedLecture[] {
  const placed = slots.flatMap(({ endAt, key, lecture, startAt }) =>
    // The key of a date is its uid and the lecture id. A day only Study knows has no end and no uid.
    lecture ? [{ lecture, startAt, uid: endAt ? key.slice(0, -(lecture.id.length + 1)) : null }] : []
  );
  const without = undated.map((lecture) => ({ lecture, startAt: null, uid: null }));

  return [...placed, ...without].sort((a, b) => a.lecture.number - b.lecture.number);
}

/** What to read next: a started open lecture first, otherwise the oldest open one. */
export function continueEntry(entries: LectureEntry[]): LectureEntry | undefined {
  const open = entries.filter((entry) => entry.state === "open");
  return open.find((entry) => (entry.slot.lecture?.position ?? 0) > 0) ?? open[0];
}

/** The calendar week (ISO 8601): the week with the first Thursday of the year is week 1. */
export function isoWeek(date: Date): number {
  const thursday = addDays(startOfWeek(date), 3);
  const newYear = new Date(thursday.getFullYear(), 0, 1);
  // Rounded, because a day with a clock change is an hour shorter or longer.
  const days = Math.round((thursday.getTime() - newYear.getTime()) / 86_400_000);

  return Math.floor(days / 7) + 1;
}

export const lecturePath = (remoteId: string) => `lecture/${encodeURIComponent(remoteId)}?tab=read`;

export const subjectPath = (remoteId: string) => `subject/${encodeURIComponent(remoteId)}`;
