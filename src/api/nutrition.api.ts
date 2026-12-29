import {
  ActivityDay,
  BrushingAnswer,
  BrushingInput,
  BrushingSession,
  Combo,
  DiaryEntry,
  DrinkKind,
  Food,
  FoodSearchResult,
  Meal,
  NutritionDay,
  NutritionProfile,
  NutritionProfileResponse,
  NutritionStats,
  Per100,
  RecentFood,
  SleepNight,
  SleepNightInput,
  WaterEntry,
  WeightPoint
} from "../types";
import { apiRequest } from "./client";

/** Logs one food. Use `foodId` for a stored food or `offCode` for an Open Food Facts product. */
export type EntryInput = {
  amount: number;
  /** Chosen on the device, so the backend ignores a replay of the same change. */
  clientId: string;
  day: string;
  foodId?: string;
  meal: Meal;
  offCode?: string;
  portionLabel?: string;
};

export type EntryPatch = { amount?: number; day?: string; meal?: Meal };

export type CanteenEntryInput = { amount: number; clientId: string; day: string; meal: Meal; name: string; per100: Per100 };

export type WaterInput = { clientId: string; day: string; kind: DrinkKind; ml: number };

export type FoodInput = {
  barcode?: string;
  brand?: string;
  carbs: number;
  fat: number;
  fiber?: number;
  kcal: number;
  name: string;
  portions?: { amount: number; label: string }[];
  protein: number;
  salt?: number;
  sugar?: number;
  unit: "G" | "ML";
};

export type ComboInput = { items: { amount: number; foodId?: string; offCode?: string; portionLabel?: string }[]; name: string; servings: number };

const base = "/nutrition";
const range = (from: string, to: string) => `from=${from}&to=${to}`;

export const nutritionApi = {
  day: (token: string, day: string) => apiRequest<NutritionDay>(`${base}/day/${day}`, { token }),
  createEntry: (token: string, input: EntryInput) => apiRequest<DiaryEntry>(`${base}/entries`, { body: input, method: "POST", token }),
  updateEntry: (token: string, id: string, patch: EntryPatch) => apiRequest<DiaryEntry>(`${base}/entries/${id}`, { body: patch, method: "PATCH", token }),
  removeEntry: (token: string, id: string) => apiRequest<void>(`${base}/entries/${id}`, { method: "DELETE", token }),
  copyEntries: (token: string, entryIds: string[], toDay: string, toMeal: Meal) =>
    apiRequest<DiaryEntry[]>(`${base}/entries/copy`, { body: { entryIds, toDay, toMeal }, method: "POST", token }),
  clearMeal: (token: string, day: string, meal: Meal) => apiRequest<{ deleted: number }>(`${base}/day/${day}/meals/${meal}`, { method: "DELETE", token }),
  createCanteenEntry: (token: string, input: CanteenEntryInput) => apiRequest<DiaryEntry>(`${base}/entries/canteen`, { body: input, method: "POST", token }),
  addWater: (token: string, input: WaterInput) => apiRequest<WaterEntry>(`${base}/water`, { body: input, method: "POST", token }),
  removeWater: (token: string, id: string) => apiRequest<void>(`${base}/water/${id}`, { method: "DELETE", token }),

  search: (token: string, query: string, page = 1) => apiRequest<FoodSearchResult>(`${base}/foods/search?q=${encodeURIComponent(query)}&page=${page}`, { token }),
  barcode: (token: string, code: string) => apiRequest<Food>(`${base}/foods/barcode/${encodeURIComponent(code)}`, { token }),
  recent: (token: string) => apiRequest<RecentFood[]>(`${base}/foods/recent?limit=20`, { token }),
  favorites: (token: string) => apiRequest<Food[]>(`${base}/foods/favorites`, { token }),
  /** `idOrCode` is a food id or "off:<code>". */
  addFavorite: (token: string, idOrCode: string) => apiRequest<Food>(`${base}/foods/${encodeURIComponent(idOrCode)}/favorite`, { method: "PUT", token }),
  removeFavorite: (token: string, id: string) => apiRequest<void>(`${base}/foods/${id}/favorite`, { method: "DELETE", token }),
  customFoods: (token: string) => apiRequest<Food[]>(`${base}/foods/custom`, { token }),
  createFood: (token: string, input: FoodInput) => apiRequest<Food>(`${base}/foods`, { body: input, method: "POST", token }),
  updateFood: (token: string, id: string, input: FoodInput) => apiRequest<Food>(`${base}/foods/${id}`, { body: input, method: "PATCH", token }),
  removeFood: (token: string, id: string) => apiRequest<void>(`${base}/foods/${id}`, { method: "DELETE", token }),

  combos: (token: string) => apiRequest<Combo[]>(`${base}/combos`, { token }),
  createCombo: (token: string, input: ComboInput) => apiRequest<Combo>(`${base}/combos`, { body: input, method: "POST", token }),
  updateCombo: (token: string, id: string, input: ComboInput) => apiRequest<Combo>(`${base}/combos/${id}`, { body: input, method: "PATCH", token }),
  removeCombo: (token: string, id: string) => apiRequest<void>(`${base}/combos/${id}`, { method: "DELETE", token }),
  logCombo: (token: string, id: string, input: { clientId: string; day: string; meal: Meal }) =>
    apiRequest<DiaryEntry[]>(`${base}/combos/${id}/log`, { body: input, method: "POST", token }),

  profile: (token: string) => apiRequest<NutritionProfileResponse>(`${base}/profile`, { token }),
  updateProfile: (token: string, patch: Partial<NutritionProfile>) => apiRequest<NutritionProfileResponse>(`${base}/profile`, { body: patch, method: "PUT", token }),
  weight: (token: string) => apiRequest<WeightPoint[]>(`${base}/weight`, { token }),
  putWeight: (token: string, day: string, kg: number) => apiRequest<WeightPoint>(`${base}/weight/${day}`, { body: { kg }, method: "PUT", token }),
  removeWeight: (token: string, day: string) => apiRequest<void>(`${base}/weight/${day}`, { method: "DELETE", token }),
  putActivity: (token: string, day: string, input: { activeKcal: number; steps: number }) =>
    apiRequest<unknown>(`${base}/activity/${day}`, { body: input, method: "PUT", token }),
  activity: (token: string, from: string, to: string) => apiRequest<ActivityDay[]>(`${base}/activity?${range(from, to)}`, { token }),
  stats: (token: string, from: string, to: string) => apiRequest<NutritionStats>(`${base}/stats?${range(from, to)}`, { token }),

  sleep: (token: string, from: string, to: string) => apiRequest<SleepNight[]>(`${base}/sleep?${range(from, to)}`, { token }),
  /** Answers the stored night, which is the old one when the user corrected it before (the backend keeps corrections). */
  putSleep: (token: string, day: string, input: SleepNightInput) => apiRequest<SleepNight>(`${base}/sleep/${day}`, { body: input, method: "PUT", token }),
  removeSleep: (token: string, day: string) => apiRequest<void>(`${base}/sleep/${day}`, { method: "DELETE", token }),

  brushing: (token: string, from: string, to: string) => apiRequest<BrushingSession[]>(`${base}/brushing?${range(from, to)}`, { token }),
  addBrushing: (token: string, input: BrushingInput) => apiRequest<BrushingAnswer>(`${base}/brushing`, { body: input, method: "POST", token }),
  removeBrushing: (token: string, id: string) => apiRequest<void>(`${base}/brushing/${id}`, { method: "DELETE", token })
};
