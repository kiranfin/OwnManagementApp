import { View } from "react-native";
import { CanteenMeal } from "../../types";
import { dietLabel } from "../../utils/canteen";
import { StatusPill } from "../ui/StatusPill";

/** Diet pill (Vegan, Vegetarisch) plus the pictogram labels (Veganer Renner, Schwein). */
export function MealTags({ max, meal }: { max?: number; meal: CanteenMeal }) {
  const diet = dietLabel(meal);
  const labels = max === undefined ? meal.labels : meal.labels.slice(0, Math.max(0, max - (diet ? 1 : 0)));

  if (!diet && !labels.length) return null;

  return (
    <View className="flex-row flex-wrap items-center gap-1.5">
      {diet ? <StatusPill label={diet} tone="success" /> : null}
      {labels.map((label) => (
        <StatusPill key={label} label={label} tone={label === "Veganer Renner" ? "accent" : "neutral"} />
      ))}
    </View>
  );
}
