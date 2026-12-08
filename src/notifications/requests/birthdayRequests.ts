import { Birthday } from "../../types";
import { nextOccurrence } from "../../utils/birthdays";
import { addDays, normalizeTime, startOfDay } from "../../utils/todoDates";
import { buildDateRequest } from "./dateRequest";

/**
 * iOS keeps at most 64 pending local notifications and todos and household share that budget,
 * so only the nearest birthdays are scheduled. The scheduler re-runs on every app start and data change,
 * so later ones get scheduled as they come closer.
 */
const MAX_BIRTHDAY_NOTIFICATIONS = 30;

/** Next occurrence of the birthday at `time` ("HH:mm"). If that moment already passed today, it is next year's. */
function birthdayNotificationDate(birthday: Birthday, time: string, now: Date) {
  const [hours, minutes] = normalizeTime(time, "09:00").split(":").map(Number);
  const atTime = (day: Date) => {
    const date = new Date(day);
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  const first = atTime(nextOccurrence(birthday, now));
  return first > now ? first : atTime(nextOccurrence(birthday, addDays(startOfDay(now), 1)));
}

export function buildBirthdayRequests(birthdays: Birthday[], time: string) {
  const now = new Date();

  return birthdays
    .map((birthday) => ({ birthday, date: birthdayNotificationDate(birthday, time, now) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_BIRTHDAY_NOTIFICATIONS)
    .map(({ birthday, date }) => {
      const age = birthday.year === null ? null : date.getFullYear() - birthday.year;

      return buildDateRequest({
        body: age !== null && age > 0 ? `Wird heute ${age}.` : "Denk dran zu gratulieren.",
        data: { itemId: birthday.id, module: "birthdays" },
        date,
        identifier: `birthday-${birthday.id}-${date.getFullYear()}`,
        title: `${birthday.name} hat heute Geburtstag`
      });
    });
}
