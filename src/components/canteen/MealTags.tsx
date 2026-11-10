import { StyleSheet, View } from "react-native";
import { CanteenMeal } from "../../types";
import { dietLabel } from "../../utils/canteen";
import { StatusPill } from "../ui/StatusPill";

/** Diet pill (Vegan, Vegetarisch) plus the pictogram labels (Veganer Renner, Schwein). */
export function MealTags({ max, meal }: { max?: number; meal: CanteenMeal }) {
  const diet = dietLabel(meal);
  const labels = max === undefined ? meal.labels : meal.labels.slice(0, Math.max(0, max - (diet ? 1 : 0)));

  if (!diet && !labels.length) return null;

  return (
    <View style={styles.row}>
      {diet ? <StatusPill label={diet} tone="success" /> : null}
      {labels.map((label) => (
        <StatusPill key={label} label={label} tone={label === "Veganer Renner" ? "accent" : "neutral"} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  }
});
