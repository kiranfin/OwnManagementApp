import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Combo, Food } from "../../types";
import { formatKcal, unitLabel } from "../../utils/nutrition";
import { Plus } from "../ui/icons";
import { Text } from "../ui/Text";

type RowProps = {
  /** The add is on its way: the plus is dimmed and ignores presses. */
  adding?: boolean;
  addLabel: string;
  detail: string;
  onAdd: () => void;
  onOpen: () => void;
  title: string;
};

function Row({ adding, addLabel, detail, onAdd, onOpen, title }: RowProps) {
  const tokens = useTokens();

  return (
    <View className="min-h-14 flex-row items-center">
      <Pressable accessibilityRole="button" className="min-h-14 min-w-0 flex-1 justify-center py-2 pl-4 active:opacity-70" onPress={onOpen}>
        <Text numberOfLines={1} variant="body">
          {title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {detail}
        </Text>
      </Pressable>
      <Pressable accessibilityLabel={addLabel} accessibilityRole="button" className={`size-11 items-center justify-center active:opacity-70 ${adding ? "opacity-40" : ""}`} disabled={adding} onPress={onAdd}>
        <View className="size-8 items-center justify-center rounded-full bg-accent-soft">
          <Plus color={tokens.accentText} size={18} />
        </View>
      </Pressable>
    </View>
  );
}

type FoodRowProps = { food: Food; onAdd: () => void; onOpen: () => void; /** Amount of the last entry, shown instead of "pro 100 g". */ lastAmount?: number };

/** A food in the search results and lists: name, brand and kcal, a plus to add it with the usual amount. */
export function FoodRow({ food, lastAmount, onAdd, onOpen }: FoodRowProps) {
  const unit = unitLabel(food.unit);
  const kcal = lastAmount ? `${formatKcal((food.kcal * lastAmount) / 100)} kcal, ${formatKcal(lastAmount)} ${unit}` : `${formatKcal(food.kcal)} kcal pro 100 ${unit}`;
  const detail = [food.brand, kcal].filter(Boolean).join(", ");

  return <Row addLabel={`${food.name} hinzufügen`} detail={food.favorite ? `${detail}, Favorit` : detail} onAdd={onAdd} onOpen={onOpen} title={food.name} />;
}

type ComboRowProps = { adding: boolean; combo: Combo; onAdd: () => void; onOpen: () => void };

/** A saved combo. Plus logs one serving. */
export function ComboRow({ adding, combo, onAdd, onOpen }: ComboRowProps) {
  const items = combo.items.length;
  return <Row adding={adding} addLabel={`${combo.name} eintragen`} detail={`${formatKcal(combo.perServing.kcal)} kcal pro Portion, ${items} ${items === 1 ? "Zutat" : "Zutaten"}`} onAdd={onAdd} onOpen={onOpen} title={combo.name} />;
}
