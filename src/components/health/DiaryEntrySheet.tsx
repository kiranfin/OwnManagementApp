import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { EntryPatch } from "../../api/nutrition.api";
import { DiaryEntry, Meal } from "../../types";
import { amountLabel, AMOUNT_STEP, formatKcal, formatNumber, MAX_AMOUNT, MEAL_SEGMENTS, scaleValues, unitLabel } from "../../utils/nutrition";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Segmented } from "../ui/Segmented";
import { Stepper } from "../ui/Stepper";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type DiaryEntrySheetProps = {
  entry: DiaryEntry | null;
  onClose: () => void;
  onDelete: (entry: DiaryEntry) => void;
  onSave: (entry: DiaryEntry, patch: EntryPatch) => void;
};

/** Per 100 values of an entry. A diary entry stores the values of its amount, so they are scaled back. */
function per100Of(entry: DiaryEntry) {
  const factor = entry.amount > 0 ? 100 / entry.amount : 0;
  return { carbs: entry.carbs * factor, fat: entry.fat * factor, kcal: entry.kcal * factor, protein: entry.protein * factor };
}

/** Change the amount or the meal of a diary entry, or delete it. Canteen entries use grams like any other. */
export function DiaryEntrySheet({ entry, onClose, onDelete, onSave }: DiaryEntrySheetProps) {
  const [amount, setAmount] = useState(entry?.amount ?? 100);
  const [meal, setMeal] = useState<Meal>(entry?.meal ?? "LUNCH");

  useEffect(() => {
    if (!entry) return;
    setAmount(entry.amount);
    setMeal(entry.meal);
    // Only reset when another entry is opened, not when the cached entry object is replaced after a save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.id]);

  const values = useMemo(() => (entry ? scaleValues(per100Of(entry), amount) : null), [amount, entry]);
  if (!entry || !values) return null;

  const unit = unitLabel(entry.unit);
  const changed = amount !== entry.amount || meal !== entry.meal;
  // Drinks are backed by a water entry, their amount is changed there.
  const fixedAmount = entry.source === "DRINK";

  const save = () => {
    const patch: EntryPatch = {};
    if (amount !== entry.amount) patch.amount = amount;
    if (meal !== entry.meal) patch.meal = meal;
    onSave(entry, patch);
  };

  return (
    <BottomSheet onClose={onClose} visible>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="gap-4 px-5 pt-2">
          <View className="gap-1">
            <Text variant="h3">{entry.name}</Text>
            <View className="flex-row items-center gap-1.5">
              <Text tone="muted" variant="bodyS">{[entry.brand, amountLabel(entry)].filter(Boolean).join(", ")}</Text>
              {entry.source === "CANTEEN" ? <Tag label="Kantine" tone="amber" /> : null}
            </View>
          </View>

          {fixedAmount ? null : <Stepper accessibilityLabel={`Menge in ${unit}`} live max={MAX_AMOUNT} min={1} onChange={setAmount} step={AMOUNT_STEP} unit={unit} value={amount} />}

          <View accessibilityLabel={`${formatKcal(values.kcal)} Kilokalorien`} className="gap-3 rounded-md bg-tag-red p-4">
            <Text className="text-tag-red-text" tabular variant="h2">{`${formatKcal(values.kcal)} kcal`}</Text>
            <Text className="text-tag-red-text opacity-80" tabular variant="bodyS">
              {`Eiweiß ${formatNumber(values.protein, 1)} g, Kohlenhydrate ${formatNumber(values.carbs, 1)} g, Fett ${formatNumber(values.fat, 1)} g`}
            </Text>
          </View>

          <Segmented onChange={setMeal} options={MEAL_SEGMENTS} value={meal} />

          <View className="gap-2">
            <Button block disabled={!changed} onPress={save}>
              Speichern
            </Button>
            <Button block onPress={() => onDelete(entry)} variant="danger-text">
              Eintrag löschen
            </Button>
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
