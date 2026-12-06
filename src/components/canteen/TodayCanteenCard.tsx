import { View } from "react-native";
import { useCanteenUpcoming } from "../../hooks/useCanteen";
import { useCanteenSettingsStore } from "../../store/canteen.store";
import { useTokens } from "../../theme/useTokens";
import { defaultCanteenDate, dietLabel, highlightMeals, mealPrice, relativeCanteenDay } from "../../utils/canteen";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";
import { MealPhoto } from "./MealPhoto";

/**
 * Mensa preview on Heute: the two main dishes of the next day with a menu.
 * After 14 Uhr it already shows the next day. Renders nothing while loading or when the request fails.
 */
export function TodayCanteenCard({ onPress }: { onPress: () => void }) {
  const tokens = useTokens();
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const upcoming = useCanteenUpcoming(defaultCanteenDate());
  const day = upcoming.data?.day;

  if (!day) return null;

  const { meals, rest } = highlightMeals(day);
  if (!meals.length) return null;

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center gap-2">
        <Text className="flex-1" variant="h5">{`Mensa ${relativeCanteenDay(day.date)}`}</Text>
        <Text className="shrink" numberOfLines={1} tone="muted" variant="bodyS">
          {day.locationName.replace(/^Mensa\s+/, "")}
        </Text>
        <ChevronRight color={tokens.inkFaint} size={18} />
      </View>

      <View className="flex-row gap-2.5">
        {meals.map((meal) => {
          const diet = dietLabel(meal);
          const tag = diet ?? meal.labels.find((label) => label !== "Veganer Renner") ?? null;
          return (
            <View className="min-w-0 flex-1 gap-1.5" key={meal.id}>
              <MealPhoto className="size-12 rounded-sm" uri={meal.imageUrl} />
              <Text numberOfLines={2} variant="labelS">
                {meal.name}
              </Text>
              <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
                {mealPrice(meal, priceGroup)}
                {tag ? (
                  <Text tone={diet ? "success" : "muted"} variant={diet ? "labelS" : "bodyS"}>
                    {`, ${tag}`}
                  </Text>
                ) : null}
              </Text>
            </View>
          );
        })}
      </View>

      {rest > 0 ? (
        <Text className="border-t border-line pt-2.5" tone="muted" variant="bodyS">
          {`und ${rest} weitere ${rest === 1 ? "Gericht" : "Gerichte"}`}
        </Text>
      ) : null}
    </Card>
  );
}
