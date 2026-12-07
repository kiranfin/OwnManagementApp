import { View } from "react-native";
import { useCanteenUpcoming } from "../../hooks/useCanteen";
import { useCanteenSettingsStore } from "../../store/canteen.store";
import { CanteenMeal, CanteenPriceGroup } from "../../types";
import { CANTEEN_CLOSING_HOUR, defaultCanteenDate, dietLabel, highlightMeals, mealPrice, relativeCanteenDay } from "../../utils/canteen";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Utensils } from "../ui/icons";
import { Text } from "../ui/Text";
import { MealPhoto } from "./MealPhoto";

const TONE = "amber";

/** One dish on a light tile: photo on top, then name, price and diet. */
function MealTile({ meal, priceGroup }: { meal: CanteenMeal; priceGroup: CanteenPriceGroup }) {
  const diet = dietLabel(meal);

  return (
    <View className="min-w-0 flex-1 overflow-hidden rounded-md bg-surface">
      <MealPhoto className="h-24 w-full" uri={meal.imageUrl} />
      <View className="gap-1 px-3 pb-3 pt-2">
        <Text numberOfLines={2} variant="labelS">
          {meal.name}
        </Text>
        <Text numberOfLines={1} tabular tone="soft" variant="bodyS">
          {mealPrice(meal, priceGroup)}
          {diet ? <Text tone="success" variant="labelS">{`, ${diet}`}</Text> : null}
        </Text>
      </View>
    </View>
  );
}

/**
 * Mensa on Heute: the two main dishes of the next day with a menu, each with its photo.
 * After closing time it already shows the next day. Renders nothing while loading, without a menu or when the request fails.
 */
export function TodayCanteenWidget({ onPress }: { onPress: () => void }) {
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const upcoming = useCanteenUpcoming(defaultCanteenDate());
  const day = upcoming.data?.day;

  if (!day) return null;

  const { meals, rest } = highlightMeals(day);
  if (!meals.length) return null;

  const when = relativeCanteenDay(day.date);
  const place = day.locationName.replace(/^Mensa\s+/, "");
  const opening = when === "heute" ? `bis ${CANTEEN_CLOSING_HOUR} Uhr` : place;

  return (
    <TodayWidget accessibilityLabel={`Mensa ${when}: ${meals.map((meal) => meal.name).join(" oder ")}`} onPress={onPress} tone={TONE}>
      <TodayWidgetHeader
        icon={Utensils}
        right={
          <Text className={todayWidgetText[TONE]} variant="bodyS">
            {opening}
          </Text>
        }
        title={`Mensa ${when}`}
        tone={TONE}
      />
      <View className="flex-row gap-2.5">
        {meals.map((meal) => (
          <MealTile key={meal.id} meal={meal} priceGroup={priceGroup} />
        ))}
      </View>
      {rest > 0 ? (
        <Text className={todayWidgetText[TONE]} variant="bodyS">
          {`und ${rest} ${rest === 1 ? "weiteres Gericht" : "weitere Gerichte"} in ${place}`}
        </Text>
      ) : null}
    </TodayWidget>
  );
}
