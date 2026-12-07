import { useEffect, useState } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ShoppingList } from "../../types";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Trash2 } from "../ui/icons";
import { Text } from "../ui/Text";

type ShoppingClearSheetProps = {
  /** The market to clear, null closes the sheet. */
  list: ShoppingList | null;
  onClear: (list: ShoppingList, onlyChecked: boolean) => void;
  onClose: () => void;
};

/** Asks before a market is emptied. Offers to delete only the checked items as well. */
export function ShoppingClearSheet({ list, onClear, onClose }: ShoppingClearSheetProps) {
  const tokens = useTokens();
  // Keeps the last market while the sheet slides out.
  const [shown, setShown] = useState<ShoppingList | null>(list);

  useEffect(() => {
    if (list) setShown(list);
  }, [list]);

  const total = shown?.items.length ?? 0;
  const done = shown?.items.filter((item) => item.checked).length ?? 0;

  return (
    <BottomSheet onClose={onClose} visible={Boolean(list)}>
      {shown ? (
        <View className="gap-5 px-5 pb-7 pt-2">
          <View className="items-center gap-2">
            <View className="mb-1 size-14 items-center justify-center rounded-full bg-danger-soft">
              <Trash2 color={tokens.dangerText} size={24} />
            </View>
            <Text className="text-center" variant="h4">{`${shown.name} leeren?`}</Text>
            <Text className="max-w-[300px] text-center" tone="soft" variant="body">
              {`Alle ${total} Einträge bei ${shown.name} werden gelöscht, auch die erledigten.`}
            </Text>
          </View>

          <View className="gap-2">
            <Button block onPress={() => onClear(shown, false)} variant="danger">
              {`Alles löschen (${total})`}
            </Button>
            {done > 0 ? (
              <Button block onPress={() => onClear(shown, true)} variant="secondary">
                {`Nur erledigte löschen (${done})`}
              </Button>
            ) : null}
            <Button block onPress={onClose} variant="ghost">
              Abbrechen
            </Button>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}
