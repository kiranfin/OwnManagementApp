import { useState } from "react";
import { View } from "react-native";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { CanteenMeal } from "../../types";
import { canteenPer100, CANTEEN_PORTIONS, CANTEEN_STEP_GRAMS, DEFAULT_CANTEEN_GRAMS, formatKcal, scaleValues } from "../../utils/nutrition";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Stepper } from "../ui/Stepper";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

const MAX_GRAMS = 2000;

type CanteenEatenSectionProps = { date: string; meal: CanteenMeal; onDone: () => void };

/**
 * "Gegessen" in the canteen dish sheet: the menu gives values per 100 g, so the portion is chosen in grams and the dish
 * goes into Health as lunch. Only shown for dishes with kcal per 100 g.
 */
export function CanteenEatenSection({ date, meal, onDone }: CanteenEatenSectionProps) {
  const { addCanteenEntry } = useNutritionActions();
  const [grams, setGrams] = useState(DEFAULT_CANTEEN_GRAMS);
  const [saving, setSaving] = useState(false);
  const per100 = canteenPer100(meal.nutrition);
  if (!per100) return null;

  const kcal = scaleValues(per100, grams).kcal;
  const submit = async () => {
    setSaving(true);
    const created = await addCanteenEntry({ amount: grams, day: date, meal: "LUNCH", name: meal.name, per100 });
    setSaving(false);
    if (created) onDone();
  };

  return (
    <View className="gap-3">
      <SectionTitle>Gegessen</SectionTitle>
      <ChipRow>
        {CANTEEN_PORTIONS.map((portion) => (
          <Chip active={grams === portion.grams} key={portion.id} label={`${portion.label}, ${portion.grams} g`} onPress={() => setGrams(portion.grams)} />
        ))}
      </ChipRow>
      <Stepper accessibilityLabel="Menge in Gramm" live max={MAX_GRAMS} min={CANTEEN_STEP_GRAMS} onChange={setGrams} step={CANTEEN_STEP_GRAMS} unit="g" value={grams} />
      <Text tabular tone="muted" variant="bodyS">{`Etwa ${formatKcal(kcal)} kcal, kommt zum Mittagessen`}</Text>
      <Button block loading={saving} onPress={() => void submit()} variant="secondary">Als gegessen eintragen</Button>
    </View>
  );
}
