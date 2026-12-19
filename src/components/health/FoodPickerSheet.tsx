import { useState } from "react";
import { View } from "react-native";
import { useFoodSearch } from "../../hooks/useFoodSearch";
import { Food } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { ListGroup } from "../ui/ListGroup";
import { SearchField } from "../ui/SearchField";
import { LoadingLine } from "../ui/LoadingLine";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { FoodRow } from "./FoodRow";

type FoodPickerSheetProps = { onClose: () => void; onPick: (food: Food) => void; visible: boolean };

/** Searches foods and hands back the one that was picked, for the ingredients of a combo. */
export function FoodPickerSheet({ onClose, onPick, visible }: FoodPickerSheetProps) {
  const [text, setText] = useState("");
  const search = useFoodSearch(text);

  const pick = (food: Food) => {
    setText("");
    onPick(food);
  };

  return (
    <BottomSheet onClose={onClose} title="Zutat suchen" visible={visible}>
      <View className="gap-3 px-5 pb-2">
        <SearchField autoFocus onChangeText={setText} placeholder="Lebensmittel suchen" value={text} />
      </View>
      <BottomSheetScrollView contentContainerStyle={{ gap: 12, minHeight: 240, paddingBottom: 24, paddingHorizontal: 20 }}>
        {search.pending || search.isLoading ? <LoadingLine label="Suche läuft" tone="muted" variant="bodyS" /> : null}
        {search.isError ? <StateView message={search.error.message} title="Suche fehlgeschlagen" type="error" /> : null}
        {search.active && !search.isLoading && !search.pending && !search.isError && search.items.length === 0 ? <StateView title="Nichts gefunden" /> : null}
        {search.items.length > 0 ? (
          <ListGroup>
            {search.items.map((food) => (
              <FoodRow food={food} key={food.id ?? food.offCode ?? food.name} onAdd={() => pick(food)} onOpen={() => pick(food)} />
            ))}
          </ListGroup>
        ) : null}
        {search.active ? <Text tone="muted" variant="caption">Daten von Open Food Facts</Text> : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
