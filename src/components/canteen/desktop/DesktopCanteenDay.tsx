import type { UseQueryResult } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { CanteenFilter } from "../../../store/canteen.store";
import { CanteenDay, CanteenMeal, CanteenPriceGroup } from "../../../types";
import { canteenSections, dietLabel, mealPrice } from "../../../utils/canteen";
import { Button } from "../../ui/Button";
import { SkeletonRows } from "../../ui/Skeleton";
import { Text } from "../../ui/Text";

type DesktopCanteenDayProps = {
  date: string;
  filter: CanteenFilter;
  isToday: boolean;
  menu: UseQueryResult<CanteenDay> | undefined;
  onOpen: (meal: CanteenMeal) => void;
  priceGroup: CanteenPriceGroup;
  selectedId: string | null;
};

function MealCard({ meal, onPress, priceGroup, selected }: { meal: CanteenMeal; onPress: () => void; priceGroup: CanteenPriceGroup; selected: boolean }) {
  const diet = dietLabel(meal);
  const tag = diet ?? meal.labels[0] ?? meal.subcategory;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`w-full gap-2 rounded-sm border-2 bg-surface p-2.5 active:opacity-70 ${selected ? "border-accent" : "border-line"}`}
      onPress={onPress}
    >
      <Text variant="labelS">{meal.name}</Text>
      <View className="flex-row flex-wrap items-center justify-between gap-1.5">
        <Text className="shrink" numberOfLines={1} tone={diet ? "success" : "muted"} variant="caption">
          {tag ?? ""}
        </Text>
        <Text tabular tone="muted" variant="caption">
          {mealPrice(meal, priceGroup)}
        </Text>
      </View>
    </Pressable>
  );
}

/** One day of the week: its meals under each other, sides and desserts below their category. */
export function DesktopCanteenDay({ date, filter, isToday, menu, onOpen, priceGroup, selectedId }: DesktopCanteenDayProps) {
  const day = menu?.data;
  const sections = day && !day.closed ? canteenSections(day, filter) : null;
  const groups = sections ? [...(sections.mains.length ? [{ meals: sections.mains, name: "" }] : []), ...sections.carousels, ...sections.sides] : [];
  const weekday = new Date(`${date}T12:00:00`);

  return (
    <View className={`gap-2 rounded-md p-2 ${isToday ? "bg-accent-soft" : ""}`}>
      <Text accessibilityRole="header" className="px-1" tone={isToday ? "accent" : "ink"} variant="label">
        {`${weekday.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")} ${weekday.getDate()}.`}
      </Text>
      {!menu || menu.isLoading ? (
        <SkeletonRows count={3} />
      ) : menu.isError ? (
        <View className="gap-2 px-1">
          <Text tone="muted" variant="bodyS">
            Speiseplan konnte nicht geladen werden.
          </Text>
          <Button onPress={() => void menu.refetch()} size="sm" variant="secondary">
            Erneut versuchen
          </Button>
        </View>
      ) : day?.closed ? (
        <Text className="px-1" tone="muted" variant="bodyS">
          Geschlossen oder noch kein Plan.
        </Text>
      ) : groups.length === 0 ? (
        <Text className="px-1" tone="muted" variant="bodyS">
          Für diesen Filter gibt es nichts.
        </Text>
      ) : (
        groups.map((group) => (
          <View className="gap-2" key={group.name}>
            {group.name ? (
              <Text className="px-1 pt-1" tone="muted" variant="caption">
                {group.name}
              </Text>
            ) : null}
            {group.meals.map((meal) => (
              <MealCard key={meal.id} meal={meal} onPress={() => onOpen(meal)} priceGroup={priceGroup} selected={meal.id === selectedId} />
            ))}
          </View>
        ))
      )}
    </View>
  );
}
