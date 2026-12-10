import { LucideIcon, Moon, Sun, Apple, Utensils } from "../components/ui/icons";
import { TagTone } from "../components/ui/Tag";
import { CanteenNutrition, DiaryEntry, DrinkKind, Food, FoodUnit, MacroTotals, Meal, NutritionDay, Per100 } from "../types";

/** Order of the meals in the diary. */
export const MEAL_ORDER: Meal[] = ["BREAKFAST", "LUNCH", "SNACK", "DINNER"];

export const MEAL_META: Record<Meal, { icon: LucideIcon; label: string; short: string; tone: TagTone; toLabel: string; emptyHour: number | null }> = {
  BREAKFAST: { emptyHour: 10, icon: Sun, label: "Frühstück", short: "Früh", toLabel: "zum Frühstück", tone: "amber" },
  DINNER: { emptyHour: 20, icon: Moon, label: "Abendessen", short: "Abend", toLabel: "zum Abendessen", tone: "plum" },
  LUNCH: { emptyHour: 14, icon: Utensils, label: "Mittagessen", short: "Mittag", toLabel: "zum Mittagessen", tone: "green" },
  SNACK: { emptyHour: null, icon: Apple, label: "Snacks", short: "Snack", toLabel: "zu den Snacks", tone: "red" }
};

/** Options of the meal switch in sheets and search, in the order of the board: Früh, Mittag, Abend, Snack. */
export const MEAL_SEGMENTS: { label: string; value: Meal }[] = (["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const).map((meal) => ({ label: MEAL_META[meal].short, value: meal }));

/** "Zum Abendessen hinzufügen", "Zu den Snacks hinzufügen". */
export function addToMealLabel(meal: Meal) {
  const target = MEAL_META[meal].toLabel;
  return `${target.charAt(0).toUpperCase()}${target.slice(1)} hinzufügen`;
}

/** The meal a new entry most likely belongs to at this time of day. */
export function defaultMeal(now = new Date()): Meal {
  const hour = now.getHours();
  if (hour < 10) return "BREAKFAST";
  if (hour < 15) return "LUNCH";
  if (hour < 18) return "SNACK";
  return "DINNER";
}

/** Canteen portion sizes in grams. Normal is what the board shows as the default. */
export const CANTEEN_PORTIONS = [
  { grams: 350, id: "small", label: "Klein" },
  { grams: 450, id: "normal", label: "Normal" },
  { grams: 550, id: "large", label: "Groß" }
] as const;
export const CANTEEN_STEP_GRAMS = 25;
export const DEFAULT_CANTEEN_GRAMS = 450;

/** Step of the amount stepper in grams or ml. */
export const AMOUNT_STEP = 10;
export const MAX_AMOUNT = 20_000;

/** Liters in a glass, for the "Noch X Gläser" line. */
export const GLASS_ML = 250;
export const WATER_SEGMENTS = 10;

export const DRINK_KINDS: { hint: string | null; kcalPer100: number; kind: DrinkKind; label: string }[] = [
  { hint: null, kcalPer100: 0, kind: "WATER", label: "Wasser" },
  { hint: null, kcalPer100: 0, kind: "TEA", label: "Tee" },
  { hint: null, kcalPer100: 0, kind: "COFFEE", label: "Kaffee" },
  { hint: "Saft zählt mit 45 kcal pro 100 ml im Tagebuch.", kcalPer100: 45, kind: "JUICE", label: "Saft" },
  { hint: "Limo zählt mit 42 kcal pro 100 ml im Tagebuch.", kcalPer100: 42, kind: "SODA", label: "Limo" },
  { hint: "Milch zählt mit 47 kcal pro 100 ml im Tagebuch.", kcalPer100: 47, kind: "MILK", label: "Milch" }
];

export const DRINK_LABELS = Object.fromEntries(DRINK_KINDS.map((drink) => [drink.kind, drink.label])) as Record<DrinkKind, string>;

export const WATER_SIZES = [
  { label: "Glas", ml: 250 },
  { label: "Becher", ml: 330 },
  { label: "Flasche", ml: 500 },
  { label: "Groß", ml: 750 }
] as const;

/** German number format: "1.480", "78,4". */
export function formatNumber(value: number, digits = 0) {
  const fixed = Math.abs(value).toFixed(digits);
  const [whole, decimals] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return `${sign}${grouped}${decimals ? `,${decimals}` : ""}`;
}

export const formatKcal = (value: number) => formatNumber(Math.round(value));

/** 1250 gives "1,25 l", 2500 "2,5 l", 2000 "2 l". */
export function formatLiters(ml: number) {
  const liters = Math.round(ml / 10) / 100;
  return `${formatNumber(liters, 2).replace(/,?0+$/, "")} l`;
}

export const unitLabel = (unit: FoodUnit) => (unit === "ML" ? "ml" : "g");

/** "60 g", "1 Stück, 120 g". */
export function amountLabel(entry: Pick<DiaryEntry, "amount" | "portionLabel" | "unit">) {
  const amount = `${formatNumber(entry.amount, entry.amount % 1 === 0 ? 0 : 1)} ${unitLabel(entry.unit)}`;
  return entry.portionLabel ? `${entry.portionLabel}, ${amount}` : amount;
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

/** Values of an amount (g or ml) of a food whose values are per 100. */
export function scaleValues(per100: Per100, amount: number): MacroTotals {
  const factor = amount / 100;
  return { carbs: round(per100.carbs * factor), fat: round(per100.fat * factor), kcal: round(per100.kcal * factor), protein: round(per100.protein * factor) };
}

/** Reference of a food in a request: the stored id, or the Open Food Facts code of a product that is not stored. */
export function foodRef(food: Pick<Food, "id" | "offCode">) {
  return food.id ? { foodId: food.id } : { offCode: food.offCode ?? undefined };
}

/** Stable key of a food in lists and in the favorite request. */
export function foodKey(food: Pick<Food, "id" | "offCode">) {
  return food.id ?? `off:${food.offCode}`;
}

/** Share of a goal, 0 to 1 (more than 1 when over). */
export function share(value: number, goal: number) {
  return goal > 0 ? value / goal : 0;
}

export function mealEntries(day: NutritionDay | undefined, meal: Meal) {
  return day?.meals.find((entry) => entry.meal === meal)?.entries ?? [];
}

/** The last meal whose usual time has passed and which is still empty, for "Abendessen fehlt". Null when nothing is missing. */
export function missingMeal(day: NutritionDay, now = new Date()): Meal | null {
  const due = MEAL_ORDER.filter((meal) => {
    const hour = MEAL_META[meal].emptyHour;
    return hour !== null && now.getHours() >= hour && mealEntries(day, meal).length === 0;
  });
  return due.length > 0 ? due[due.length - 1] : null;
}

/** Number of filled segments of the water bar. */
export function waterSegments(ml: number, goalMl: number, count = WATER_SEGMENTS) {
  return Math.min(count, Math.floor(share(ml, goalMl) * count + 1e-9));
}

/** Amount a quick add uses: the last amount, else the first portion of the food, else 100 g or ml. */
export function quickAmount(food: Pick<Food, "portions">, lastAmount?: number, lastPortionLabel?: string | null) {
  if (lastAmount) return { amount: lastAmount, portionLabel: lastPortionLabel ?? undefined };
  const portion = food.portions[0];
  return portion ? { amount: portion.amount, portionLabel: portion.label } : { amount: 100, portionLabel: undefined };
}

/** Reads a number typed with a decimal comma or point. Null for empty or invalid text. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** Values per 100 g of a canteen dish, or null when the menu has no kcal or gives its values for another reference. */
export function canteenPer100(nutrition: CanteenNutrition | null | undefined): Per100 | null {
  if (!nutrition || nutrition.energyKcal === null || !/^100\s*g$/i.test(nutrition.per.trim())) return null;
  return { carbs: nutrition.carbohydrates ?? 0, fat: nutrition.fat ?? 0, kcal: nutrition.energyKcal, protein: nutrition.protein ?? 0 };
}

const KCAL_PER_GRAM = { carbs: 4, fat: 9, protein: 4 } as const;

/** Share of protein, carbs and fat in the energy, in whole percent (rounded so they add up to 100). Zeros without any energy. */
export function macroEnergySplit(grams: { carbs: number; fat: number; protein: number }) {
  const energy = { carbs: grams.carbs * KCAL_PER_GRAM.carbs, fat: grams.fat * KCAL_PER_GRAM.fat, protein: grams.protein * KCAL_PER_GRAM.protein };
  const total = energy.carbs + energy.fat + energy.protein;
  if (total <= 0) return { carbs: 0, fat: 0, protein: 0 };
  const protein = Math.round((energy.protein / total) * 100);
  const carbs = Math.round((energy.carbs / total) * 100);
  return { carbs, fat: 100 - protein - carbs, protein };
}
