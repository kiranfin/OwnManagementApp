import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { CanteenMeal, CanteenNutrition, CanteenPriceGroup } from "../../types";
import { formatCanteenDate, formatEuro, PRICE_GROUP_LABELS } from "../../utils/canteen";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { X } from "../ui/icons";
import { SectionTitle } from "../ui/Typography";
import { MealPhoto } from "./MealPhoto";
import { MealTags } from "./MealTags";
import { fonts } from "../../theme/fonts";

type CanteenMealSheetProps = {
  date: string;
  meal: CanteenMeal | null;
  onClose: () => void;
  priceGroup: CanteenPriceGroup;
};

const PRICE_ORDER: CanteenPriceGroup[] = ["students", "employees", "guests"];

function formatAmount(value: number | null, unit: string) {
  if (value === null) return null;
  const rounded = unit === "kcal" ? Math.round(value).toString() : value.toFixed(1).replace(".", ",");
  return `${rounded} ${unit}`;
}

function nutritionRows(nutrition: CanteenNutrition) {
  return [
    { label: "Brennwert", value: formatAmount(nutrition.energyKcal, "kcal") },
    { label: "Kohlenhydrate", value: formatAmount(nutrition.carbohydrates, "g") },
    { label: "Eiweiß", value: formatAmount(nutrition.protein, "g") },
    { label: "Fett", value: formatAmount(nutrition.fat, "g") },
    { label: "Zucker", value: formatAmount(nutrition.sugar, "g") },
    { label: "Salz", value: formatAmount(nutrition.salt, "g") }
  ].filter((row): row is { label: string; value: string } => row.value !== null);
}

/** Details of one meal: photo, all three prices, allergens and nutrition. */
export function CanteenMealSheet({ date, meal, onClose, priceGroup }: CanteenMealSheetProps) {
  const colors = useThemeColors();

  if (!meal) return null;

  const unit = meal.prices.unit ? ` / ${meal.prices.unit}` : "";
  const nutrition = meal.nutrition ? nutritionRows(meal.nutrition) : [];
  const heading = [meal.subcategory ?? meal.category, formatCanteenDate(date)].join(" · ");

  return (
    <BottomSheet onClose={onClose} showHandle={false} visible>
      <BottomSheetScrollView contentContainerStyle={styles.scroll}>
        <View>
          <MealPhoto className="h-[210px] w-full" iconSize={36} uri={meal.imageUrl} />
          <Pressable
            accessibilityLabel="Schließen"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onClose}
            style={[styles.close, { backgroundColor: colors.card }]}
          >
            <X color={colors.textSoft} size={16} />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={styles.titleBlock}>
            <Text numberOfLines={1} style={[styles.overline, { color: colors.muted }]}>
              {heading}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>{meal.name}</Text>
            <MealTags meal={meal} />
          </View>

          <View style={styles.prices}>
            {PRICE_ORDER.map((group) => {
              const active = group === priceGroup;
              return (
                <View
                  key={group}
                  style={[styles.priceTile, { backgroundColor: active ? colors.accentSoft : colors.input }]}
                >
                  <Text numberOfLines={1} style={[styles.priceLabel, { color: active ? colors.accentText : colors.muted }]}>
                    {PRICE_GROUP_LABELS[group]}
                  </Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.priceValue, { color: colors.text }]}>
                    {formatEuro(meal.prices[group])}
                  </Text>
                </View>
              );
            })}
          </View>
          {unit ? <Text style={[styles.meta, { color: colors.muted }]}>{`Preise je ${meal.prices.unit}`}</Text> : null}

          {meal.allergens.length || meal.additives.length ? (
            <View style={styles.block}>
              <SectionTitle>Allergene und Zusatzstoffe</SectionTitle>
              {meal.allergens.length ? (
                <View style={styles.chips}>
                  {meal.allergens.map((allergen) => (
                    <Text key={allergen} style={[styles.allergen, { backgroundColor: colors.input, color: colors.textSoft }]}>
                      {allergen}
                    </Text>
                  ))}
                </View>
              ) : null}
              {meal.additives.length ? (
                <Text style={[styles.meta, { color: colors.muted }]}>{`Mit ${meal.additives.join(", ")}`}</Text>
              ) : null}
            </View>
          ) : null}

          {nutrition.length && meal.nutrition ? (
            <View style={styles.block}>
              <SectionTitle>{`Nährwerte pro ${meal.nutrition.per}`}</SectionTitle>
              <View style={[styles.nutrition, { backgroundColor: colors.input }]}>
                {nutrition.map((row) => (
                  <View key={row.label} style={styles.nutritionCell}>
                    <Text style={[styles.nutritionValue, { color: colors.text }]}>{row.value}</Text>
                    <Text style={[styles.nutritionLabel, { color: colors.muted }]}>{row.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  allergen: {
    borderRadius: radius.full,
    fontSize: 13,
    fontFamily: fonts.semibold,
    overflow: "hidden",
    paddingHorizontal: spacing.md,
    paddingVertical: 5
  },
  block: {
    gap: spacing.sm
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  close: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 36,
    justifyContent: "center",
    position: "absolute",
    right: 14,
    top: 14,
    width: 36
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg
  },
  meta: {
    ...typography.meta,
    marginTop: -spacing.sm
  },
  nutrition: {
    borderRadius: radius.md,
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
    rowGap: spacing.md
  },
  nutritionCell: {
    gap: 1,
    width: "33.33%"
  },
  nutritionLabel: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  nutritionValue: {
    fontSize: 15,
    fontFamily: fonts.bold
  },
  overline: {
    ...typography.overline
  },
  priceLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  priceTile: {
    borderRadius: 14,
    flex: 1,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 10
  },
  priceValue: {
    ...typography.section
  },
  prices: {
    flexDirection: "row",
    gap: spacing.sm
  },
  scroll: {
    paddingBottom: 32
  },
  title: {
    ...typography.title
  },
  titleBlock: {
    gap: 6
  }
});
