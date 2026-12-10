import { HealthReminderSettings } from "../../store/notification.store";
import { Meal, NutritionDay } from "../../types";
import { formatLiters } from "../../utils/nutrition";
import { shiftDay, todayDay } from "../../utils/nutritionDay";
import { combineDateTime, normalizeTime } from "../../utils/todoDates";
import { buildDateRequest } from "./dateRequest";
import { activeSnooze, Snoozes, WATER_SNOOZE_ID, WATER_SNOOZE_KEY } from "./snooze";

/** Notification category with the "+250 ml" and "Später" buttons, registered in `notificationCategories.ts`. */
export const HEALTH_WATER_CATEGORY = "health-water";

/** Reminders are planned for today and tomorrow. The scheduler plans again on every app start and data change. */
const PLANNED_DAYS = 2;
const MEAL_REMINDERS: { fallback: string; key: "breakfast" | "dinner" | "lunch"; meal: Meal; title: string }[] = [
  { fallback: "10:00", key: "breakfast", meal: "BREAKFAST", title: "Frühstück" },
  { fallback: "14:00", key: "lunch", meal: "LUNCH", title: "Mittagessen" },
  { fallback: "20:00", key: "dinner", meal: "DINNER", title: "Abendessen" }
];

const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

const WATER_TITLE = "Zeit für Wasser";

function waterRequests(settings: HealthReminderSettings["water"], today: NutritionDay | undefined, snoozes: Snoozes, now: Date) {
  const goalReached = today ? today.water.totalMl >= today.goal.waterMl : false;
  const until = activeSnooze(snoozes, WATER_SNOOZE_KEY, now);
  const requests = [];

  for (let offset = 0; offset < PLANNED_DAYS; offset += 1) {
    if (offset === 0 && goalReached) continue;
    const day = shiftDay(todayDay(now), offset);
    for (let hour = settings.startHour; hour <= settings.endHour; hour += settings.intervalHours) {
      const date = combineDateTime(day, clock(hour));
      if (!date || date <= now || (until && date < until)) continue;
      const progress = offset === 0 && today ? `Heute ${formatLiters(today.water.totalMl)} von ${formatLiters(today.goal.waterMl)}.` : "Ein Glas Wasser jetzt?";
      requests.push(
        buildDateRequest({ body: progress, categoryIdentifier: HEALTH_WATER_CATEGORY, data: { day, module: "health" }, date, identifier: `health-water-${day}-${hour}`, title: WATER_TITLE })
      );
    }
  }
  if (until && !goalReached) requests.push(waterSnoozeRequest(until, today));
  return requests;
}

/** The reminder "Später" brings back, planned here so the scheduler keeps it. */
function waterSnoozeRequest(until: Date, today: NutritionDay | undefined) {
  const body = today ? `Heute ${formatLiters(today.water.totalMl)} von ${formatLiters(today.goal.waterMl)}.` : "Ein Glas Wasser jetzt?";
  return buildDateRequest({ body, categoryIdentifier: HEALTH_WATER_CATEGORY, data: { module: "health" }, date: until, identifier: WATER_SNOOZE_ID, title: WATER_TITLE });
}

function mealRequests(settings: HealthReminderSettings["meals"], today: NutritionDay | undefined, now: Date) {
  const requests = [];

  for (let offset = 0; offset < PLANNED_DAYS; offset += 1) {
    const day = shiftDay(todayDay(now), offset);
    for (const reminder of MEAL_REMINDERS) {
      const logged = offset === 0 && today ? (today.meals.find((entry) => entry.meal === reminder.meal)?.entries.length ?? 0) > 0 : false;
      const date = combineDateTime(day, normalizeTime(settings[reminder.key], reminder.fallback));
      if (logged || !date || date <= now) continue;
      requests.push(
        buildDateRequest({ body: "Trag es kurz ein, solange du es noch weißt.", data: { day, meal: reminder.meal, module: "health" }, date, identifier: `health-meal-${day}-${reminder.meal}`, title: `${reminder.title} noch nicht eingetragen` })
      );
    }
  }
  return requests;
}

/**
 * Local reminders of the Health module: water at a fixed interval until the goal is reached, and meals that have no entry
 * yet at their time. `today` is the cached diary of today, without it nothing is skipped. A water snooze skips the
 * water reminders before it and adds one at its time.
 */
export function buildHealthRequests(settings: HealthReminderSettings, today: NutritionDay | undefined, snoozes: Snoozes, now = new Date()) {
  return [...(settings.water.enabled ? waterRequests(settings.water, today, snoozes, now) : []), ...(settings.meals.enabled ? mealRequests(settings.meals, today, now) : [])];
}
