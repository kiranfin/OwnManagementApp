import { View } from "react-native";
import { CanteenMeal, CanteenNutrition, CanteenPriceGroup } from "../../types";
import { formatCanteenDate, formatEuro, PRICE_GROUP_LABELS } from "../../utils/canteen";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { IconButton } from "../ui/IconButton";
import { X } from "../ui/icons";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { CanteenEatenSection } from "./CanteenEatenSection";
import { MealPhoto } from "./MealPhoto";
import { MealTags } from "./MealTags";

type CanteenMealSheetProps = {
  /** Windows only: the week beside the panel stays usable. */
  beside?: boolean;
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
export function CanteenMealSheet({ beside, date, meal, onClose, priceGroup }: CanteenMealSheetProps) {
  if (!meal) return null;

  const nutrition = meal.nutrition ? nutritionRows(meal.nutrition) : [];
  const heading = [meal.subcategory ?? meal.category, formatCanteenDate(date)].join(", ");

  return (
    <BottomSheet beside={beside} desktop="panel" onClose={onClose} ownClose showHandle={false} visible>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View>
          <MealPhoto className="h-[210px] w-full" iconSize={36} uri={meal.imageUrl} />
          <View className="absolute right-3.5 top-3.5">
            <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} />
          </View>
        </View>

        <View className="gap-4 px-5 pt-4">
          <View className="gap-1.5">
            <Text numberOfLines={1} tone="muted" variant="caption">
              {heading}
            </Text>
            <Text variant="h3">{meal.name}</Text>
            <MealTags meal={meal} />
          </View>

          <View className="flex-row gap-2">
            {PRICE_ORDER.map((group) => {
              const active = group === priceGroup;
              return (
                <View className={`flex-1 gap-0.5 rounded-sm px-3 py-2.5 ${active ? "bg-accent-soft" : "bg-surface-sunken"}`} key={group}>
                  <Text numberOfLines={1} tone={active ? "accent" : "muted"} variant="caption">
                    {PRICE_GROUP_LABELS[group]}
                  </Text>
                  <Text adjustsFontSizeToFit numberOfLines={1} tabular variant="h5">
                    {formatEuro(meal.prices[group])}
                  </Text>
                </View>
              );
            })}
          </View>
          {meal.prices.unit ? (
            <Text className="-mt-2" tone="muted" variant="bodyS">{`Preise je ${meal.prices.unit}`}</Text>
          ) : null}

          {meal.allergens.length || meal.additives.length ? (
            <View className="gap-2">
              <SectionTitle>Allergene und Zusatzstoffe</SectionTitle>
              {meal.allergens.length ? (
                <View className="flex-row flex-wrap gap-1.5">
                  {meal.allergens.map((allergen) => (
                    <Tag key={allergen} label={allergen} />
                  ))}
                </View>
              ) : null}
              {meal.additives.length ? (
                <Text tone="muted" variant="bodyS">{`Mit ${meal.additives.join(", ")}`}</Text>
              ) : null}
            </View>
          ) : null}

          {nutrition.length && meal.nutrition ? (
            <View className="gap-2">
              <SectionTitle>{`Nährwerte pro ${meal.nutrition.per}`}</SectionTitle>
              <View className="flex-row flex-wrap gap-y-3 rounded-md bg-surface-sunken px-3.5 py-3">
                {nutrition.map((row) => (
                  <View className="w-1/3 gap-px" key={row.label}>
                    <Text tabular variant="h6">
                      {row.value}
                    </Text>
                    <Text tone="muted" variant="caption">
                      {row.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <CanteenEatenSection date={date} key={meal.id} meal={meal} onDone={onClose} />
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
