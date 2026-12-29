import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Meal } from "../types";

/** Routes of the Health module, registered in both the Heute and the Module stack. */
export type HealthRoutes = {
  /** `day` is the day a brushing counts for, defaults to today (until 05:00 the day before). */
  Brushing: { day?: string } | undefined;
  BrushSettings: undefined;
  Combo: { comboId?: string } | undefined;
  CustomFood: { barcode?: string; foodId?: string; name?: string } | undefined;
  FoodScan: { day: string; meal: Meal };
  FoodSearch: { day: string; meal: Meal };
  Health: undefined;
  HealthReminders: undefined;
  NutritionGoals: undefined;
  NutritionHistory: undefined;
  /** `day` is the wake day, defaults to today. */
  Sleep: { day?: string } | undefined;
  SleepSettings: undefined;
  /** `day` defaults to today. */
  Steps: { day?: string } | undefined;
  /** `add` is the millilitres a launcher shortcut or link logs once when the screen opens (`health/wasser?add=250`). */
  Water: { add?: number; day?: string } | undefined;
  Weight: undefined;
};

/** Navigation of the Health screens. Typed against the module's own routes, so the screens do not depend on one stack. */
export const useHealthNavigation = () => useNavigation<NativeStackNavigationProp<HealthRoutes>>();

export const useHealthRoute = <Name extends keyof HealthRoutes>() => useRoute<RouteProp<HealthRoutes, Name>>();
