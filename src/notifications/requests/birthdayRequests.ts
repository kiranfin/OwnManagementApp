import { Birthday } from "../../types";
import { nextOccurrence } from "../../utils/birthdays";
import { openGiftCount } from "../../utils/gifts";
import { addDays, normalizeTime, startOfDay } from "../../utils/todoDates";
import { buildDateRequest } from "./dateRequest";

/**
 * iOS keeps at most 64 pending local notifications and todos and household share that budget,
 * so only the nearest birthdays are scheduled (early reminders and the day itself share the 30, nearest first).
 * The scheduler re-runs on every app start and data change, so later ones get scheduled as they come closer.
 */
export const MAX_BIRTHDAY_NOTIFICATIONS = 30;

const DEFAULT_TIME = "09:00";

/** The day at `time` ("HH:mm"). */
function atTime(day: Date, time: string) {
  const [hours, minutes] = normalizeTime(time, DEFAULT_TIME).split(":").map(Number);
  const date = new Date(day);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

/** Next occurrence of the birthday at `time`. If that moment already passed today, it is next year's. */
function birthdayNotificationDate(birthday: Birthday, time: string, now: Date) {
  const first = atTime(nextOccurrence(birthday, now), time);
  return first > now ? first : atTime(nextOccurrence(birthday, addDays(startOfDay(now), 1)), time);
}

/** Days before the birthday of the early reminder. A birthday's own setting wins over the app's, 0 means none. */
export function resolveLeadDays(birthday: Pick<Birthday, "leadDays">, defaultLeadDays: number) {
  return birthday.leadDays ?? defaultLeadDays;
}

type Candidate = { birthday: Birthday; date: Date; kind: "day" | "lead"; leadDays: number };

function leadWording(leadDays: number) {
  return leadDays === 1 ? "morgen" : `in ${leadDays} Tagen`;
}

function dayRequest({ birthday, date }: Candidate) {
  const age = birthday.year === null ? null : date.getFullYear() - birthday.year;

  return buildDateRequest({
    body: age !== null && age > 0 ? `Wird heute ${age}.` : "Denk dran zu gratulieren.",
    data: { itemId: birthday.id, module: "birthdays" },
    date,
    identifier: `birthday-${birthday.id}-${date.getFullYear()}`,
    title: `${birthday.name} hat heute Geburtstag`
  });
}

/** "Wird 25 · 2 Geschenkideen offen", or a nudge when there is nothing to say yet. */
function leadBody(birthday: Birthday, birthdayDay: Date) {
  const age = birthday.year === null ? null : birthdayDay.getFullYear() - birthday.year;
  const open = openGiftCount(birthday);
  const parts = [
    age !== null && age > 0 ? `Wird ${age}` : null,
    open > 0 ? `${open} ${open === 1 ? "Geschenkidee" : "Geschenkideen"} offen` : null
  ].filter((part): part is string => part !== null);

  return parts.length ? parts.join(" · ") : "Zeit, ein Geschenk zu überlegen.";
}

function leadRequest({ birthday, date, leadDays }: Candidate) {
  const birthdayDay = addDays(startOfDay(date), leadDays);

  return buildDateRequest({
    body: leadBody(birthday, birthdayDay),
    data: { itemId: birthday.id, module: "birthdays" },
    date,
    identifier: `birthday-lead-${birthday.id}-${birthdayDay.getFullYear()}`,
    title: `${birthday.name} hat ${leadWording(leadDays)} Geburtstag`
  });
}

/** The early reminder of one birthday, none when it is switched off or its moment is already past. */
function leadCandidate(birthday: Birthday, dayDate: Date, time: string, defaultLeadDays: number, now: Date): Candidate | null {
  const leadDays = resolveLeadDays(birthday, defaultLeadDays);
  if (leadDays <= 0) return null;
  const date = atTime(addDays(startOfDay(dayDate), -leadDays), time);

  return date > now ? { birthday, date, kind: "lead", leadDays } : null;
}

/**
 * Notifications of the birthdays: one on the day at `time` and, when `defaultLeadDays` or the birthday's own
 * `leadDays` is above 0, an early one that many days before (it already shows the open gift ideas). Early reminders whose
 * moment has passed are skipped, so a birthday in three days with a seven day lead only reminds on the day.
 */
export function buildBirthdayRequests(birthdays: Birthday[], time: string, defaultLeadDays = 0, now = new Date()) {
  const candidates = birthdays.flatMap((birthday): Candidate[] => {
    const date = birthdayNotificationDate(birthday, time, now);
    const lead = leadCandidate(birthday, date, time, defaultLeadDays, now);

    return [{ birthday, date, kind: "day", leadDays: 0 }, ...(lead ? [lead] : [])];
  });

  return candidates
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_BIRTHDAY_NOTIFICATIONS)
    .map((candidate) => (candidate.kind === "lead" ? leadRequest(candidate) : dayRequest(candidate)));
}
