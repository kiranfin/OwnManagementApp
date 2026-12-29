import { ComponentType } from "react";
import { BrushingScreen } from "../screens/health/BrushingScreen";
import { BrushSettingsScreen } from "../screens/health/BrushSettingsScreen";
import { ComboScreen } from "../screens/health/ComboScreen";
import { CustomFoodScreen } from "../screens/health/CustomFoodScreen";
import { FoodScanScreen } from "../screens/health/FoodScanScreen";
import { FoodSearchScreen } from "../screens/health/FoodSearchScreen";
import { HealthScreen } from "../screens/health/HealthScreen";
import { HealthRemindersScreen } from "../screens/health/HealthRemindersScreen";
import { NutritionGoalsScreen } from "../screens/health/NutritionGoalsScreen";
import { NutritionHistoryScreen } from "../screens/health/NutritionHistoryScreen";
import { SleepScreen } from "../screens/health/SleepScreen";
import { SleepSettingsScreen } from "../screens/health/SleepSettingsScreen";
import { StepsScreen } from "../screens/health/StepsScreen";
import { WaterScreen } from "../screens/health/WaterScreen";
import { WeightScreen } from "../screens/health/WeightScreen";
import { HealthRoutes } from "./healthRoutes";

/** The Health screens in registration order. Both the Heute and the Module stack register all of them. */
export const healthScreens: { component: ComponentType; name: keyof HealthRoutes }[] = [
  { component: HealthScreen, name: "Health" },
  { component: FoodSearchScreen, name: "FoodSearch" },
  { component: FoodScanScreen, name: "FoodScan" },
  { component: CustomFoodScreen, name: "CustomFood" },
  { component: ComboScreen, name: "Combo" },
  { component: WaterScreen, name: "Water" },
  { component: NutritionGoalsScreen, name: "NutritionGoals" },
  { component: NutritionHistoryScreen, name: "NutritionHistory" },
  { component: WeightScreen, name: "Weight" },
  { component: HealthRemindersScreen, name: "HealthReminders" },
  { component: StepsScreen, name: "Steps" },
  { component: SleepScreen, name: "Sleep" },
  { component: SleepSettingsScreen, name: "SleepSettings" },
  { component: BrushingScreen, name: "Brushing" },
  { component: BrushSettingsScreen, name: "BrushSettings" }
];
