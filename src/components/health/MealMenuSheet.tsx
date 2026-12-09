import { View } from "react-native";
import { Meal } from "../../types";
import { MEAL_META } from "../../utils/nutrition";
import { BottomSheet } from "../ui/BottomSheet";
import { Copy, Trash2 } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";

type MealMenuSheetProps = {
  empty: boolean;
  meal: Meal | null;
  onClear: (meal: Meal) => void;
  onClose: () => void;
  onCopy: (meal: Meal) => void;
};

/** Menu of a meal section: copy it somewhere else, or empty it. */
export function MealMenuSheet({ empty, meal, onClear, onClose, onCopy }: MealMenuSheetProps) {
  return (
    <BottomSheet onClose={onClose} title={meal ? MEAL_META[meal].label : undefined} visible={meal !== null}>
      {meal ? (
        <View className="px-5 pb-6">
          <ListGroup>
            <ListRow chevron icon={Copy} onPress={() => onCopy(meal)} subtitle={empty ? "Noch nichts eingetragen" : undefined} title="Kopieren nach" />
            <ListRow destructive icon={Trash2} onPress={() => onClear(meal)} title="Mahlzeit leeren" />
          </ListGroup>
        </View>
      ) : null}
    </BottomSheet>
  );
}
