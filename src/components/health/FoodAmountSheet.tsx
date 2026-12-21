import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useFoodActions } from "../../hooks/useFoodActions";
import { useTokens } from "../../theme/useTokens";
import { Food, Meal } from "../../types";
import { addToMealLabel, AMOUNT_STEP, formatKcal, formatNumber, MAX_AMOUNT, MEAL_SEGMENTS, scaleValues, unitLabel } from "../../utils/nutrition";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { ChipRow, Chip } from "../ui/Chip";
import { Star } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Stepper } from "../ui/Stepper";
import { Text } from "../ui/Text";

const SOURCE_LABELS = { BASIC: "Basislebensmittel", CUSTOM: "Eigenes Lebensmittel", OFF: "Open Food Facts" } as const;

type FoodAmountSheetProps = {
  /** The amount used last time, offered as a chip ("Zuletzt, 60 g"). */
  lastAmount?: number;
  meal: Meal;
  onAdd: (food: Food, entry: { amount: number; meal: Meal; portionLabel?: string }) => void;
  onClose: () => void;
  /** Fires once the sheet has slid out completely, e.g. to show a toast that must not appear over the sheet. */
  onClosed?: () => void;
  food: Food | null;
  /** Replaces "Zum Abendessen hinzufügen" and hides the meal switch, for picking an ingredient of a combo. */
  submitLabel?: string;
};

function MacroCell({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1">
      <Text className="text-tag-red-text" tabular variant="h6">
        {value}
      </Text>
      <Text className="text-tag-red-text opacity-80" variant="caption">
        {label}
      </Text>
    </View>
  );
}

function Per100Cell({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1">
      <Text tabular variant="labelS">
        {value}
      </Text>
      <Text tone="muted" variant="caption">
        {label}
      </Text>
    </View>
  );
}

/**
 * The amount of a food in a bottom sheet (not a screen): grams with a stepper and portion chips, the result
 * updates live, then the food is added to a meal. Board "Menge anpassen".
 */
export function FoodAmountSheet({ food: openFood, lastAmount, meal: initialMeal, onAdd, onClose, onClosed, submitLabel }: FoodAmountSheetProps) {
  const tokens = useTokens();
  const { setFavorite } = useFoodActions();
  const [amount, setAmount] = useState(100);
  const [portionLabel, setPortionLabel] = useState<string | undefined>();
  const [meal, setMeal] = useState(initialMeal);
  const [favorite, setFavoriteState] = useState(false);
  // The parent clears the food to close the sheet. The last food stays drawn while the sheet slides out.
  const lastFood = useRef(openFood);
  if (openFood) lastFood.current = openFood;
  const food = openFood ?? lastFood.current;

  useEffect(() => {
    if (!openFood) return;
    setAmount(lastAmount ?? 100);
    setPortionLabel(undefined);
    setMeal(initialMeal);
    setFavoriteState(openFood.favorite);
    // Only reset when another food is opened, not when the meal switch of the parent changes under the sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openFood]);

  const values = useMemo(() => (food ? scaleValues(food, amount) : null), [amount, food]);
  if (!food || !values) return null;

  const unit = unitLabel(food.unit);
  const chips = [
    ...(lastAmount ? [{ amount: lastAmount, label: `Zuletzt, ${formatNumber(lastAmount)} ${unit}`, portion: undefined }] : []),
    ...food.portions.map((portion) => ({ amount: portion.amount, label: `${portion.label}, ${formatNumber(portion.amount)} ${unit}`, portion: portion.label })),
    { amount: 100, label: `100 ${unit}`, portion: undefined }
  ];
  const choose = (next: number, label?: string) => {
    setAmount(next);
    setPortionLabel(label);
  };
  const toggleFavorite = () => {
    setFavoriteState(!favorite);
    void setFavorite(food, !favorite);
  };
  const extras = [
    food.sugar !== null ? { label: "Zucker", value: `${formatNumber(food.sugar, 1)} g` } : null,
    food.fiber !== null ? { label: "Ballaststoffe", value: `${formatNumber(food.fiber, 1)} g` } : null,
    food.salt !== null ? { label: "Salz", value: `${formatNumber(food.salt, 2)} g` } : null
  ].filter((cell): cell is { label: string; value: string } => cell !== null);

  return (
    <BottomSheet onClose={onClose} onClosed={onClosed} visible={openFood !== null}>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="gap-4 px-5 pt-2">
          <View className="flex-row items-start gap-2">
            <View className="min-w-0 flex-1 gap-0.5">
              <Text variant="h3">{food.name}</Text>
              <Text tone="muted" variant="bodyS">{`${[food.brand, SOURCE_LABELS[food.source]].filter(Boolean).join(", ")}, ${formatNumber(food.kcal)} kcal pro 100 ${unit}`}</Text>
            </View>
            <Pressable accessibilityLabel={favorite ? "Favorit entfernen" : "Als Favorit merken"} accessibilityRole="button" accessibilityState={{ selected: favorite }} className="size-11 items-center justify-center" onPress={toggleFavorite}>
              <Star color={favorite ? tokens.warningText : tokens.inkMuted} fill={favorite ? tokens.warningText : "none"} size={22} />
            </Pressable>
          </View>

          <Stepper accessibilityLabel={`Menge in ${unit}`} live max={MAX_AMOUNT} min={1} onChange={(next) => choose(next)} step={AMOUNT_STEP} unit={unit} value={amount} />

          <ChipRow>
            {chips.map((chip) => (
              <Chip active={chip.amount === amount && chip.portion === portionLabel} key={chip.label} label={chip.label} onPress={() => choose(chip.amount, chip.portion)} />
            ))}
          </ChipRow>

          <View accessibilityLabel={`${formatKcal(values.kcal)} Kilokalorien`} className="gap-3 rounded-md bg-tag-red p-4">
            <Text className="text-tag-red-text" tabular variant="h2">{`${formatKcal(values.kcal)} kcal`}</Text>
            <View className="flex-row gap-3">
              <MacroCell label="Eiweiß" value={`${formatNumber(values.protein, 1)} g`} />
              <MacroCell label="Kohlenhydrate" value={`${formatNumber(values.carbs, 1)} g`} />
              <MacroCell label="Fett" value={`${formatNumber(values.fat, 1)} g`} />
            </View>
          </View>

          {extras.length > 0 ? (
            <View className="gap-2 rounded-md bg-surface-sunken p-4">
              <Text tone="muted" variant="caption">{`Pro 100 ${unit}`}</Text>
              <View className="flex-row gap-3">
                {extras.map((cell) => (
                  <Per100Cell key={cell.label} {...cell} />
                ))}
              </View>
            </View>
          ) : null}

          {submitLabel ? null : <Segmented onChange={setMeal} options={MEAL_SEGMENTS} value={meal} />}
          <Button block onPress={() => onAdd(food, { amount, meal, portionLabel })}>
            {submitLabel ?? addToMealLabel(meal)}
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
