import { Pressable, ScrollView, View } from "react-native";
import { CanteenCategory, CanteenMeal, CanteenPriceGroup } from "../../types";
import { dietLabel, mealPrice } from "../../utils/canteen";
import { Card } from "../ui/Card";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { MealPhoto } from "./MealPhoto";
import { MealTags } from "./MealTags";
import { PressableScale } from "../ui/PressableScale";

type MealListProps = {
  category: CanteenCategory;
  onOpen: (meal: CanteenMeal) => void;
  priceGroup: CanteenPriceGroup;
};

/** Big card for a main dish: photo with category badge, name, price, diet tags and calories. */
export function MainMealCard({ meal, onPress, priceGroup }: { meal: CanteenMeal; onPress: () => void; priceGroup: CanteenPriceGroup }) {
  const kcal = meal.nutrition?.energyKcal;

  return (
    <Card className="overflow-hidden p-0" onPress={onPress}>
      <View>
        <MealPhoto className="h-[156px] w-full" iconSize={32} uri={meal.imageUrl} />
        <View className="absolute left-3 top-3 rounded-full bg-surface px-2.5 py-1">
          <Text numberOfLines={1} variant="caption">
            {meal.subcategory ?? meal.category}
          </Text>
        </View>
      </View>
      <View className="gap-2 px-4 pb-4">
        <View className="flex-row items-start justify-between gap-3">
          <Text className="flex-1" variant="h6">
            {meal.name}
          </Text>
          <Text tabular variant="h6">
            {mealPrice(meal, priceGroup)}
          </Text>
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          <MealTags meal={meal} />
          {kcal ? (
            <Text tone="muted" variant="caption">{`${Math.round(kcal)} kcal pro ${meal.nutrition?.per}`}</Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Side by side cards of one category (Desserts, Salate) that scroll sideways. */
export function MealCarousel({ category, onOpen, priceGroup }: MealListProps) {
  return (
    <View className="gap-2">
      <SectionTitle>{`${category.name} · ${category.meals.length}`}</SectionTitle>
      <ScrollView className="-mx-4" contentContainerClassName="gap-3 px-4" horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
        {category.meals.map((meal) => {
          const diet = dietLabel(meal);
          const tag = diet ?? meal.labels[0] ?? meal.subcategory;
          return (
            <PressableScale accessibilityRole="button" className="w-[200px] overflow-hidden rounded-md border border-line bg-surface" key={meal.id} onPress={() => onOpen(meal)}>
              <MealPhoto className="h-28 w-full" uri={meal.imageUrl} />
              <View className="gap-1.5 p-3">
                <Text numberOfLines={2} variant="label">
                  {meal.name}
                </Text>
                <View className="flex-row items-center justify-between gap-1.5">
                  <Text className="shrink" numberOfLines={1} tone={diet ? "success" : "muted"} variant="caption">
                    {tag ?? ""}
                  </Text>
                  <Text tabular variant="labelS">
                    {mealPrice(meal, priceGroup)}
                  </Text>
                </View>
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Compact list for sides (Beilagen, Gemüse) with a small photo and the price on the right. */
export function MealSideList({ category, onOpen, priceGroup }: MealListProps) {
  const unit = category.meals.every((meal) => meal.prices.unit) ? category.meals[0].prices.unit : null;

  return (
    <View className="gap-2">
      <SectionTitle>{unit ? `${category.name} · Preis pro ${unit}` : category.name}</SectionTitle>
      <ListGroup>
        {category.meals.map((meal) => {
          const diet = dietLabel(meal);
          const sub = diet ?? meal.labels[0] ?? meal.subcategory;
          const rowUnit = !unit && meal.prices.unit ? ` pro ${meal.prices.unit}` : "";
          return (
            <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 px-4 py-2 active:opacity-70" key={meal.id} onPress={() => onOpen(meal)}>
              <MealPhoto className="size-11 rounded-sm" iconSize={18} uri={meal.imageUrl} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={2} variant="body">
                  {meal.name}
                </Text>
                {sub ? (
                  <Text numberOfLines={1} tone={diet ? "success" : "muted"} variant="bodyS">
                    {sub}
                  </Text>
                ) : null}
              </View>
              <Text tabular variant="labelS">{`${mealPrice(meal, priceGroup)}${rowUnit}`}</Text>
            </Pressable>
          );
        })}
      </ListGroup>
    </View>
  );
}
