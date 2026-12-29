import { Birthday } from "../types";
import { dayDiff, startOfDay, toIsoDate } from "./todoDates";

type BirthdayDate = Pick<Birthday, "day" | "month" | "year">;

export const MONTH_NAMES = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember"
];

export function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInBirthdayMonth(month: number, year: number | null) {
  if (month === 2) return year === null || isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** The birthday in a given calendar year. Feb 29 falls on Feb 28 in non-leap years. */
function occurrenceInYear(birthday: BirthdayDate, year: number) {
  const day = birthday.month === 2 && birthday.day === 29 && !isLeapYear(year) ? 28 : birthday.day;
  return new Date(year, birthday.month - 1, day);
}

/** This year's date, or next year's if it already passed (local midnight). */
export function nextOccurrence(birthday: BirthdayDate, now = new Date()) {
  const today = startOfDay(now);
  const thisYear = occurrenceInYear(birthday, today.getFullYear());
  return thisYear.getTime() < today.getTime() ? occurrenceInYear(birthday, today.getFullYear() + 1) : thisYear;
}

export function daysUntil(birthday: BirthdayDate, now = new Date()) {
  return dayDiff(nextOccurrence(birthday, now), now);
}

/** Age the person turns at the next occurrence, null without a birth year. */
export function turningAge(birthday: BirthdayDate, now = new Date()) {
  if (birthday.year === null) return null;
  return nextOccurrence(birthday, now).getFullYear() - birthday.year;
}

/** Age the person turns on a specific day of the calendar, null without a birth year. */
export function ageOnDate(birthday: BirthdayDate, date: Date) {
  return birthday.year === null ? null : date.getFullYear() - birthday.year;
}

export function sortByNext<T extends Birthday>(list: T[], now = new Date()) {
  return list
    .map((birthday) => ({ birthday, days: daysUntil(birthday, now) }))
    .sort((a, b) => a.days - b.days || a.birthday.name.localeCompare(b.birthday.name, "de"))
    .map((entry) => entry.birthday);
}

/** "Heute", "Morgen", "in 5 Tagen", "in 3 Wochen". */
export function relativeLabel(days: number) {
  if (days <= 0) return "Heute";
  if (days === 1) return "Morgen";
  if (days < 14) return `in ${days} Tagen`;
  return `in ${Math.floor(days / 7)} Wochen`;
}

export function relativeTone(days: number) {
  if (days <= 0) return "accent" as const;
  if (days === 1) return "warning" as const;
  return "neutral" as const;
}

/** "14. März" */
export function formatBirthdayDay(birthday: BirthdayDate) {
  return `${birthday.day}. ${MONTH_NAMES[birthday.month - 1]}`;
}

/** "14. März 1996", or "14. März" without a year. */
export function formatBirthdayDate(birthday: BirthdayDate) {
  return birthday.year === null ? formatBirthdayDay(birthday) : `${formatBirthdayDay(birthday)} ${birthday.year}`;
}

/** Maps "YYYY-MM-DD" to the birthdays that fall on that day in the month of `monthAnchor`. */
export function groupByDayForMonth(list: Birthday[], monthAnchor: Date) {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const byDay = new Map<string, Birthday[]>();

  for (const birthday of list) {
    if (birthday.month !== month + 1) continue;
    const key = toIsoDate(occurrenceInYear(birthday, year));
    const entries = byDay.get(key);
    if (entries) entries.push(birthday);
    else byDay.set(key, [birthday]);
  }

  for (const entries of byDay.values()) {
    entries.sort((a, b) => a.name.localeCompare(b.name, "de"));
  }

  return byDay;
}

/** "Anna (30), Ben" for a list of people on one day. */
export function namesWithAge(list: Birthday[], date: Date) {
  return list
    .map((birthday) => {
      const age = ageOnDate(birthday, date);
      return age !== null && age > 0 ? `${birthday.name} (${age})` : birthday.name;
    })
    .join(", ");
}

/** People whose birthday is today or tomorrow. The Heute strip shows a tile only while one of the lists is filled. */
export function birthdaysSoon(list: Birthday[], now = new Date()) {
  return {
    today: list.filter((birthday) => daysUntil(birthday, now) === 0),
    tomorrow: list.filter((birthday) => daysUntil(birthday, now) === 1)
  };
}

/** The twelve months of a year, each with its birthdays in the order of the days. */
export function birthdaysByMonth<T extends Birthday>(list: T[]) {
  return MONTH_NAMES.map((name, index) => ({
    name,
    people: list.filter((birthday) => birthday.month === index + 1).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, "de"))
  }));
}
