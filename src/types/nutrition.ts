/** Health module types. They mirror the backend DTOs in `OwnManagementBackend/src/nutrition`. */
import type { SleepSourceMode } from "./sleep";

export type Meal = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
export type FoodUnit = "G" | "ML";
export type FoodSource = "BASIC" | "OFF" | "CUSTOM";
export type EntrySource = "FOOD" | "COMBO" | "CANTEEN" | "DRINK";
export type DrinkKind = "WATER" | "TEA" | "COFFEE" | "JUICE" | "SODA" | "MILK";
export type NutritionSex = "MALE" | "FEMALE";
export type ActivityLevel = "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH";
export type GoalType = "LOSE" | "KEEP" | "GAIN";

export type FoodPortion = { amount: number; label: string };

/** Values per 100 g or ml. */
export type Per100 = { carbs: number; fat: number; kcal: number; protein: number };

/** `id` is null for an Open Food Facts product that is not stored yet, log it with `offCode`. */
export type Food = Per100 & {
  barcode: string | null;
  brand: string | null;
  favorite: boolean;
  fiber: number | null;
  id: string | null;
  name: string;
  offCode: string | null;
  portions: FoodPortion[];
  salt: number | null;
  source: FoodSource;
  sugar: number | null;
  unit: FoodUnit;
};

export type FoodSearchResult = { hasMore: boolean; items: Food[]; offError: string | null };

export type RecentFood = { food: Food; lastAmount: number; lastMeal: Meal; lastPortionLabel: string | null };

export type DiaryEntry = {
  amount: number;
  brand: string | null;
  carbs: number;
  clientId: string;
  comboId: string | null;
  day: string;
  fat: number;
  foodId: string | null;
  id: string;
  kcal: number;
  meal: Meal;
  name: string;
  portionLabel: string | null;
  protein: number;
  source: EntrySource;
  unit: FoodUnit;
};

export type WaterEntry = { createdAt: string; day: string; id: string; kind: DrinkKind; ml: number };

export type MacroTotals = { carbs: number; fat: number; kcal: number; protein: number };

export type NutritionDay = {
  activity: { activeKcal: number; steps: number } | null;
  /** Kcal the day may use: the goal plus active kcal when they are counted. */
  budget: number;
  day: string;
  goal: {
    addActivityKcal: boolean;
    carbs: number;
    fat: number;
    hotDayBonus: boolean;
    kcal: number;
    protein: number;
    /** One notification a day once the steps reach the goal. */
    stepGoalNotify: boolean;
    /** Centimeters per step, for the km. */
    stepLengthCm: number;
    /** Step goal of the day. */
    steps: number;
    waterMl: number;
  };
  meals: { entries: DiaryEntry[]; kcal: number; meal: Meal }[];
  profileSaved: boolean;
  totals: MacroTotals;
  water: { entries: WaterEntry[]; totalMl: number };
};

export type Combo = {
  id: string;
  items: { amount: number; food: Food; portionLabel: string | null }[];
  name: string;
  perServing: MacroTotals;
  servings: number;
  totals: MacroTotals;
};

export type NutritionProfile = {
  activity: ActivityLevel;
  addActivityKcal: boolean;
  birthYear: number | null;
  /** Wanted seconds per brushing. */
  brushGoalSec: number;
  /** Wanted brushings per day. */
  brushPerDay: number;
  carbsPct: number;
  fatPct: number;
  goal: GoalType;
  heightCm: number | null;
  hotDayBonus: boolean;
  kcalOverride: number | null;
  proteinPct: number;
  sex: NutritionSex | null;
  /** Wanted sleep per night in minutes. */
  sleepGoalMin: number;
  /** Minutes between putting the phone away and falling asleep, taken off a phone night. */
  sleepLatencyMin: number;
  sleepSource: SleepSourceMode;
  stepGoal: number;
  /** One notification a day once the steps reach the goal. */
  stepGoalNotify: boolean;
  /** Own step length, null while it is estimated from the height. */
  stepLengthCm: number | null;
  targetWeightKg: number | null;
  waterGoalMl: number;
  weeklyRateKg: number;
};

export type NutritionComputed = {
  bmr: number | null;
  kcalGoal: number;
  macroGrams: { carbs: number; fat: number; protein: number };
  /** Body data still missing for a computed goal: heightCm, birthYear, sex, weight. */
  missing: string[];
  stepGoal: number;
  /** Own step length or the one estimated from the height. */
  stepLengthCm: number;
  tdee: number | null;
  waterGoalMl: number;
  weightKg: number | null;
};

export type NutritionProfileResponse = { computed: NutritionComputed; profile: NutritionProfile; saved: boolean };

export type WeightPoint = { day: string; kg: number };

/** Steps and active kcal of one day, as Health Connect reported them. */
export type ActivityDay = { activeKcal: number; day: string; steps: number };

export type NutritionStatsDay = {
  carbs: number;
  day: string;
  fat: number;
  goal: number;
  inGoal: boolean;
  kcal: number;
  protein: number;
  waterMl: number;
};

export type NutritionStats = {
  averages: { carbs: number; daysInGoal: number; daysLogged: number; fat: number; kcal: number; protein: number; waterMl: number };
  days: NutritionStatsDay[];
  streak: number;
};
