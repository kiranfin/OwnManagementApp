import { CanteenDay, CanteenMeal, CanteenPriceGroup } from "../../types";
import { formatEuro, highlightMeals, relativeCanteenDay } from "../../utils/canteen";

export type MealView = {
  /** Diet tag: green for vegan and vegetarian, plain for the first pictogram label ("Schwein"), null without one. */
  diet: { label: string; tone: "green" | "plain" } | null;
  id: string;
  /** Link to the photo, null without one. */
  imageUrl: string | null;
  name: string;
  /** "3,90 €", "je 100 g 0,90 €" for buffet items. */
  price: string;
};

export type CanteenWidgetView = {
  /** "Heute", "Morgen" or "Montag". */
  dateLabel: string;
  /** Main dishes first, then the sides. */
  meals: MealView[];
  place: string;
};

/** More meals than any layout shows, so `highlightMeals` returns the whole day in its order. */
const WHOLE_DAY = 100;

function dietFor(meal: CanteenMeal): MealView["diet"] {
  if (meal.diet === "vegan") return { label: "vegan", tone: "green" };
  if (meal.diet === "vegetarian") return { label: "vegetarisch", tone: "green" };
  const [label] = meal.labels;
  return label ? { label, tone: "plain" } : null;
}

function priceFor(meal: CanteenMeal, group: CanteenPriceGroup) {
  const price = formatEuro(meal.prices[group]);
  return meal.prices.unit ? `je ${meal.prices.unit} ${price}` : price;
}

const isLoadable = (url: string | null) => (url && /^https?:\/\//.test(url) ? url : null);

function dateLabelFor(date: string, now: Date) {
  const relative = relativeCanteenDay(date, now);
  return relative === "heute" ? "Heute" : relative === "morgen" ? "Morgen" : relative.replace(/^am /, "");
}

/** What the Kantine widget shows, or null when the Mensa has no menu (closed, nothing published). */
export function buildCanteenView(day: CanteenDay | null, group: CanteenPriceGroup, now: Date): CanteenWidgetView | null {
  if (!day || day.closed) return null;
  const { meals } = highlightMeals(day, WHOLE_DAY);
  if (!meals.length) return null;

  return {
    dateLabel: dateLabelFor(day.date, now),
    meals: meals.map((meal) => ({ diet: dietFor(meal), id: meal.id, imageUrl: isLoadable(meal.imageUrl), name: meal.name, price: priceFor(meal, group) })),
    place: day.locationName
  };
}

/** "Linsen Dal mit Reis" to "Linsen Dal": the first two words, for the 2x1 widget. */
export function shortMealName(name: string) {
  return name.split(/\s+/).slice(0, 2).join(" ");
}
