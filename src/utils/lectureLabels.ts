/** German wording of the Vorlesungen module. */

import { Lecture } from "../types";
import { LectureEntry, LectureWeek, minutesLeft, UndatedSubject, isoWeek } from "./lectures";
import { addDays, formatWeekday, startOfDay } from "./todoDates";

const MINUTE_MS = 60_000;

/** "14.12." */
export function dayNumber(value: Date | string): string {
  const date = new Date(value);
  return `${date.getDate()}.${date.getMonth() + 1}.`;
}

/** "45 Min", "1 Std", "1 Std 29 Min". */
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} Min`;

  const hours = Math.floor(minutes / 60);
  return minutes % 60 === 0 ? `${hours} Std` : `${hours} Std ${minutes % 60} Min`;
}

export const weekTitle = (week: LectureWeek) => (week.isCurrent ? "Diese Woche" : `KW ${isoWeek(week.start)}`);

export function weekRangeLabel(week: LectureWeek): string {
  const range = `${dayNumber(week.start)} bis ${dayNumber(addDays(week.start, 6))}`;
  return week.isCurrent ? `KW ${isoWeek(week.start)}, ${range}` : range;
}

/** "Kalenderwoche 51, 4 von 6 offen", the label of a week in the strip. */
export function weekSpokenLabel(week: LectureWeek): string {
  const state = week.openCount > 0 ? `${week.openCount} von ${week.entries.length} offen` : week.upcomingCount > 0 ? "kommt noch" : "alles gelesen";
  return `Kalenderwoche ${isoWeek(week.start)}, ${state}`;
}

/** A date without a lecture has no title of its own: "Vorlesung vom Montag". */
export function entryTitle({ slot, state }: LectureEntry): string {
  if (slot.lecture) return slot.lecture.title;

  const weekday = new Date(slot.startAt).toLocaleDateString("de-DE", { weekday: "long" });
  return state === "upcoming" ? `Vorlesung am ${weekday}` : `Vorlesung vom ${weekday}`;
}

function entryStateLabel({ slot, state }: LectureEntry): string {
  if (state === "read") return "gelesen";
  if (state === "upcoming") return "kommt noch";
  if (state === "missing" || !slot.lecture) return "noch nicht in Study";

  const left = minutesLeft(slot.lecture);
  return slot.lecture.position > 0 ? `noch ${left} Min` : `${left} Min`;
}

/** "Mo 14.12., Vorlesung 9, 13 Min" */
export function entryMeta(entry: LectureEntry): string {
  const { lecture, startAt } = entry.slot;
  const day = `${formatWeekday(startAt)} ${dayNumber(startAt)}`;

  return [day, lecture ? `Vorlesung ${lecture.number}` : null, entryStateLabel(entry)].filter(Boolean).join(", ");
}

/** "ASE 8", short name of a lecture. */
export function entryName({ slot, subject }: LectureEntry): string {
  const course = subject.course?.abbreviation ?? subject.title;
  return slot.lecture ? `${course} ${slot.lecture.number}` : course;
}

export const entrySpokenLabel = (entry: LectureEntry) => `${entryName(entry)}, ${entryTitle(entry)}, ${entryStateLabel(entry)}`;

/** The line under the next lecture on Heute: "Weiterlesen, noch 6 Min" or "Lesen, 13 Min". */
export function readHint(lecture: Lecture): string {
  const left = minutesLeft(lecture);
  return lecture.position > 0 ? `Weiterlesen, noch ${left} Min` : `Lesen, ${left} Min`;
}

/** "ASE 8 weiterlesen, noch 6 Min" for a started lecture, else "ASE 8 lesen, 13 Min". */
export function continueLabel(entry: LectureEntry): string {
  const lecture = entry.slot.lecture;
  if (!lecture) return entryName(entry);

  const left = minutesLeft(lecture);
  return lecture.position > 0 ? `${entryName(entry)} weiterlesen, noch ${left} Min` : `${entryName(entry)} lesen, ${left} Min`;
}

/** "14 von 19 gelesen, Prüfung am 8.2.", leftovers of a dated subject say that they have no date. */
export function undatedLabel({ leftover, read, subject, total }: UndatedSubject, now: Date): string {
  const count = leftover ? `${read} von ${total} ohne Termin gelesen` : `${read} von ${total} gelesen`;
  const exam = subject.examAt && new Date(subject.examAt) >= startOfDay(now) ? subject.examAt : null;

  return exam ? `${count}, Prüfung am ${dayNumber(exam)}` : count;
}

/** How old the reading state is: "Stand vor 5 Min". */
export function syncedLabel(lastSuccessAt: string | null, now: Date): string {
  if (!lastSuccessAt) return "Noch nicht synchronisiert";

  const minutes = Math.floor((now.getTime() - new Date(lastSuccessAt).getTime()) / MINUTE_MS);
  if (minutes < 1) return "Stand gerade eben";
  if (minutes < 60) return `Stand vor ${minutes} Min`;
  if (minutes < 24 * 60) return `Stand vor ${Math.floor(minutes / 60)} Std`;
  return `Stand ${dayNumber(lastSuccessAt)}`;
}
