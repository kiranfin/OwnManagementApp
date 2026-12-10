import { useEffect, useState } from "react";
import { View } from "react-native";
import { Meal } from "../../types";
import { formatKcal, MEAL_SEGMENTS } from "../../utils/nutrition";
import { relativeDayLabel, shiftDay, todayDay } from "../../utils/nutritionDay";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";

type CopyMealSheetProps = {
  /** Number of entries and their kcal, for the summary line. */
  count: number;
  /** Day and meal the entries come from, the default target is the same meal today. */
  fromMeal: Meal;
  kcal: number;
  onClose: () => void;
  onCopy: (toDay: string, toMeal: Meal) => void;
  title: string;
  visible: boolean;
};

const DAY_OFFSETS = [-1, 0, 1];

/** Pick the day and meal that copied entries go to. Copies are plain entries, later changes to the source do not touch them. */
export function CopyMealSheet({ count, fromMeal, kcal, onClose, onCopy, title, visible }: CopyMealSheetProps) {
  const today = todayDay();
  const [toDay, setToDay] = useState(today);
  const [toMeal, setToMeal] = useState<Meal>(fromMeal);

  useEffect(() => {
    if (!visible) return;
    setToDay(todayDay());
    setToMeal(fromMeal);
  }, [fromMeal, visible]);

  return (
    <BottomSheet onClose={onClose} title={title} visible={visible}>
      <View className="gap-4 px-5 pb-6">
        <Text tone="muted" variant="body">{`${count} ${count === 1 ? "Eintrag" : "Einträge"}, ${formatKcal(kcal)} kcal`}</Text>
        <ChipRow>
          {DAY_OFFSETS.map((offset) => {
            const day = shiftDay(today, offset);
            const label = relativeDayLabel(day, today);
            return <Chip active={day === toDay} key={day} label={label} onPress={() => setToDay(day)} />;
          })}
        </ChipRow>
        <Segmented onChange={setToMeal} options={MEAL_SEGMENTS} value={toMeal} />
        <Button block onPress={() => onCopy(toDay, toMeal)}>
          Kopieren
        </Button>
      </View>
    </BottomSheet>
  );
}
