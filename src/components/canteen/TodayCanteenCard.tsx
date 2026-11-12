import { StyleSheet, Text, View } from "react-native";
import { useCanteenUpcoming } from "../../hooks/useCanteen";
import { useCanteenSettingsStore } from "../../store/canteen.store";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { defaultCanteenDate, dietLabel, highlightMeals, mealPrice, relativeCanteenDay } from "../../utils/canteen";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { MealPhoto } from "./MealPhoto";

/**
 * Mensa preview on Heute: the two main dishes of the next day with a menu.
 * After 14 Uhr it already shows the next day. Renders nothing while loading or when the request fails.
 */
export function TodayCanteenCard({ onPress }: { onPress: () => void }) {
  const colors = useThemeColors();
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const upcoming = useCanteenUpcoming(defaultCanteenDate());
  const day = upcoming.data?.day;

  if (!day) return null;

  const { meals, rest } = highlightMeals(day);
  if (!meals.length) return null;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{`Mensa ${relativeCanteenDay(day.date)}`}</Text>
        <Text numberOfLines={1} style={[styles.location, { color: colors.muted }]}>
          {day.locationName.replace(/^Mensa\s+/, "")}
        </Text>
        <ChevronRight color={colors.muted} size={18} />
      </View>

      <View style={styles.grid}>
        {meals.map((meal) => {
          const diet = dietLabel(meal);
          const tag = diet ?? meal.labels.find((label) => label !== "Veganer Renner") ?? null;
          return (
            <View key={meal.id} style={styles.meal}>
              <MealPhoto style={styles.photo} uri={meal.imageUrl} />
              <Text numberOfLines={2} style={[styles.name, { color: colors.text }]}>
                {meal.name}
              </Text>
              <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
                {mealPrice(meal, priceGroup)}
                {tag ? <Text style={diet ? { color: colors.successText, fontWeight: "600" } : undefined}>{` · ${tag}`}</Text> : null}
              </Text>
            </View>
          );
        })}
      </View>

      {rest > 0 ? (
        <Text style={[styles.footer, { borderColor: colors.border, color: colors.muted }]}>
          {`+ ${rest} weitere ${rest === 1 ? "Gericht" : "Gerichte"}`}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: 14
  },
  footer: {
    ...typography.meta,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10
  },
  grid: {
    flexDirection: "row",
    gap: 10
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  location: {
    ...typography.meta,
    flexShrink: 1
  },
  meal: {
    flex: 1,
    gap: 6,
    minWidth: 0
  },
  meta: {
    ...typography.meta
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 18
  },
  photo: {
    borderRadius: 14,
    height: 92,
    width: "100%"
  },
  title: {
    ...typography.section,
    flex: 1
  }
});
