import { CanteenFilter } from "../store/canteen.store";
import { CanteenCategory, CanteenDay, CanteenMeal, CanteenPriceGroup } from "../types";
import { addDays, dayDiff, startOfDay, toIsoDate } from "./todoDates";

/** After this hour the Mensa is closed for the day, so the module and the Heute card show the next day. */
export const CANTEEN_CLOSING_HOUR = 14;

/** Categories with small side items. They are shown as compact rows instead of photo cards. */
const SIDE_CATEGORIES = ["vorspeise", "suppe", "beilage", "beilagen", "salat", "buffet", "dessert", "nachtisch"];

export const PRICE_GROUP_LABELS: Record<CanteenPriceGroup, string> = {
  employees: "Bedienstete",
  guests: "Gäste",
  students: "Studierende"
};

function isWeekend(date: Date) {
  return date.getDay() === 0 || date.getDay() === 6;
}

function nextWeekday(date: Date) {
  let next = startOfDay(date);
  while (isWeekend(next)) next = addDays(next, 1);
  return next;
}

function mondayOf(date: Date) {
  return addDays(startOfDay(date), -((date.getDay() + 6) % 7));
}

/** The day the module opens on: today, or the next weekday once the Mensa has closed. */
export function defaultCanteenDate(now = new Date()) {
  const start = now.getHours() >= CANTEEN_CLOSING_HOUR ? addDays(now, 1) : now;
  return toIsoDate(nextWeekday(start));
}

export type CanteenStripDay = {
  date: string;
  dayNumber: string;
  isPast: boolean;
  isToday: boolean;
  weekday: string;
};

/** Monday to Friday of the week of `selected` and the week after. maxmanager publishes two weeks. */
export function canteenStripDays(selected: string, now = new Date()): CanteenStripDay[] {
  const monday = mondayOf(dateFromIso(selected));
  const days: CanteenStripDay[] = [];

  for (let offset = 0; offset < 12; offset++) {
    const date = addDays(monday, offset);
    if (isWeekend(date)) continue;
    const diff = dayDiff(date, now);
    days.push({
      date: toIsoDate(date),
      dayNumber: String(date.getDate()),
      isPast: diff < 0,
      isToday: diff === 0,
      weekday: date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").slice(0, 2)
    });
  }

  return days;
}

function dateFromIso(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Monday to Friday of the week `value` is in. */
export function canteenWeek(value: string): string[] {
  const monday = mondayOf(dateFromIso(value));
  return Array.from({ length: 5 }, (_, index) => toIsoDate(addDays(monday, index)));
}

/** "2026-11-13" + 1 -> "2026-11-14". */
export function shiftIsoDate(value: string, days: number) {
  return toIsoDate(addDays(dateFromIso(value), days));
}

/** "Mittwoch, 11. November" */
export function formatCanteenDate(value: string) {
  return dateFromIso(value).toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });
}

/** "heute", "morgen" or "am Montag". */
export function relativeCanteenDay(value: string, now = new Date()) {
  const diff = dayDiff(dateFromIso(value), now);
  if (diff === 0) return "heute";
  if (diff === 1) return "morgen";
  return `am ${dateFromIso(value).toLocaleDateString("de-DE", { weekday: "long" })}`;
}

export function formatEuro(value: number | null) {
  if (value === null) return "–";
  return `${value.toFixed(2).replace(".", ",")} €`;
}

export function mealPrice(meal: CanteenMeal, group: CanteenPriceGroup) {
  return formatEuro(meal.prices[group]);
}

export function matchesFilter(meal: CanteenMeal, filter: CanteenFilter) {
  if (filter === "all") return true;
  // Vegan dishes are vegetarian too.
  if (filter === "vegetarian") return meal.diet === "vegetarian" || meal.diet === "vegan";
  return meal.diet === filter;
}

export function isSideCategory(category: CanteenCategory) {
  return SIDE_CATEGORIES.includes(category.name.toLocaleLowerCase("de-DE"));
}

/** Main categories with at least this many meals become a horizontal row instead of big cards. */
const CAROUSEL_MIN_MEALS = 3;

export type CanteenSections = {
  /** One photo card per meal: main categories with one or two meals (Veganer Renner, Hauptgericht). */
  mains: CanteenMeal[];
  /** Main categories with three or more meals, shown as a horizontal row (Mensa Special). */
  carousels: CanteenCategory[];
  /** Side categories as compact rows (Vorspeise, Beilage, Buffet, Dessert). */
  sides: CanteenCategory[];
};

export function canteenSections(day: CanteenDay, filter: CanteenFilter): CanteenSections {
  const sections: CanteenSections = { carousels: [], mains: [], sides: [] };

  for (const category of day.categories) {
    const meals = category.meals.filter((meal) => matchesFilter(meal, filter));
    if (!meals.length) continue;
    const filtered = { ...category, meals };

    if (isSideCategory(category)) sections.sides.push(filtered);
    else if (category.meals.length >= CAROUSEL_MIN_MEALS) sections.carousels.push(filtered);
    else sections.mains.push(...meals);
  }

  return sections;
}

export function filterCounts(day: CanteenDay) {
  const meals = day.categories.flatMap((category) => category.meals);
  return {
    all: meals.length,
    fish: meals.filter((meal) => matchesFilter(meal, "fish")).length,
    meat: meals.filter((meal) => matchesFilter(meal, "meat")).length,
    vegan: meals.filter((meal) => matchesFilter(meal, "vegan")).length,
    vegetarian: meals.filter((meal) => matchesFilter(meal, "vegetarian")).length
  } satisfies Record<CanteenFilter, number>;
}

/** The meals for the Heute card: the main dishes first, side items only as a fallback. */
export function highlightMeals(day: CanteenDay, count = 2) {
  const mains = day.categories.filter((category) => !isSideCategory(category)).flatMap((category) => category.meals);
  const sides = day.categories.filter(isSideCategory).flatMap((category) => category.meals);
  const all = [...mains, ...sides];
  return { meals: all.slice(0, count), rest: Math.max(0, all.length - count) };
}

export function dietLabel(meal: CanteenMeal) {
  if (meal.diet === "vegan") return "Vegan";
  if (meal.diet === "vegetarian") return "Vegetarisch";
  return null;
}
