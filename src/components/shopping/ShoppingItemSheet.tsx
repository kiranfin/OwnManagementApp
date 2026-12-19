import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { ShoppingItemPatch } from "../../api/shopping.api";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { ShoppingItem, ShoppingList } from "../../types";
import {
  formatAmount,
  formatQuantity,
  marketColor,
  parseQuantity,
  QuantityUnit,
  quantityStep,
  quantityUnits
} from "../../utils/shopping";
import { personName } from "../../utils/people";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { Minus, Plus, Star } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

type ShoppingItemSheetProps = {
  item: ShoppingItem | null;
  lists: ShoppingList[];
  onClose: () => void;
  onDelete: (item: ShoppingItem) => void;
  onSave: (item: ShoppingItem, patch: ShoppingItemPatch) => void;
  visible: boolean;
};

function defaultAmount(unit: QuantityUnit) {
  return unit === "g" || unit === "ml" ? 100 : 1;
}

/** Details of one item: name, quantity, note, market and the mark switch. */
export function ShoppingItemSheet({ item, lists, onClose, onDelete, onSave, visible }: ShoppingItemSheetProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [marked, setMarked] = useState(false);
  const [listId, setListId] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [unit, setUnit] = useState<QuantityUnit>("Stück");
  /** Quantity typed as free text ("10er Packung"). Kept until the stepper or a unit replaces it. */
  const [freeQuantity, setFreeQuantity] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !item) return;
    const parsed = parseQuantity(item.quantity);
    setName(item.name);
    setNote(item.note ?? "");
    setMarked(item.marked);
    setListId(item.shoppingListId);
    setAmount(parsed?.amount ?? null);
    setUnit(parsed?.unit ?? "Stück");
    setFreeQuantity(parsed ? null : item.quantity);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the sheet opens (or shows another entry), not on every refetch
  }, [visible, item?.id]);

  const step = quantityStep(unit);

  const less = () => {
    if (amount === null) return;
    const next = Math.round((amount - step) * 100) / 100;
    setAmount(next > 0 ? next : null);
  };

  const more = () => {
    setFreeQuantity(null);
    setAmount(amount === null ? defaultAmount(unit) : Math.round((amount + step) * 100) / 100);
  };

  const pickUnit = (next: QuantityUnit) => {
    setFreeQuantity(null);
    if (next !== unit || amount === null) setAmount(defaultAmount(next));
    setUnit(next);
  };

  const save = () => {
    if (!item) return;
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert("Name fehlt", "Bitte gib einen Namen ein.", undefined, { tone: "info" });
      return;
    }

    const quantity = amount !== null ? formatQuantity(amount, unit) : freeQuantity;
    const patch: ShoppingItemPatch = { marked, name: trimmed, note: note.trim() || null, quantity: quantity || null };
    if (listId && listId !== item.shoppingListId) patch.shoppingListId = listId;
    onSave(item, patch);
  };

  return (
    <BottomSheet onClose={onClose} title="Eintrag bearbeiten" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <Field label="Name" maxLength={160} onChangeText={setName} placeholder="Name" returnKeyType="done" value={name} />

        <View className="gap-1.5">
          <Text tone="soft" variant="labelS">
            Menge
          </Text>
          <View className="flex-row items-center gap-2.5">
            <View className="h-11 flex-row items-center rounded-sm bg-surface-sunken">
              <Pressable
                accessibilityLabel="Weniger"
                accessibilityRole="button"
                className={`size-11 items-center justify-center active:opacity-70 ${amount === null ? "opacity-50" : ""}`}
                disabled={amount === null}
                onPress={less}
              >
                <Minus color={tokens.inkSoft} size={18} />
              </Pressable>
              <Text className="min-w-14 text-center" tabular variant="label">
                {amount === null ? "Offen" : formatAmount(amount)}
              </Text>
              <Pressable accessibilityLabel="Mehr" accessibilityRole="button" className="size-11 items-center justify-center active:opacity-70" onPress={more}>
                <Plus color={tokens.inkSoft} size={18} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 6 }} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
              {quantityUnits.map((option) => (
                <Chip active={amount !== null && option === unit} key={option} label={option} onPress={() => pickUnit(option)} />
              ))}
            </ScrollView>
          </View>
          {freeQuantity ? (
            <Text tone="muted" variant="bodyS">{`Bisher: ${freeQuantity}. Plus oder eine Einheit ersetzt das.`}</Text>
          ) : null}
        </View>

        <Field label="Notiz" maxLength={300} onChangeText={setNote} placeholder="z. B. Marke, Sorte" returnKeyType="done" value={note} />

        {lists.length > 1 ? (
          <View className="gap-1.5">
            <Text tone="soft" variant="labelS">
              Markt
            </Text>
            <ChipRow>
              {lists.map((list, index) => (
                <Chip active={list.id === listId} dotColor={marketColor(list, index)} key={list.id} label={list.name} onPress={() => setListId(list.id)} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        <View className="flex-row items-center gap-3 rounded-md bg-surface-sunken p-3">
          <IconTile icon={Star} size={40} tone="amber" />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text variant="h6">Markieren</Text>
            <Text tone="muted" variant="bodyS">
              Steht ganz oben und ist hervorgehoben
            </Text>
          </View>
          <Switch accessibilityLabel="Markieren" onChange={setMarked} value={marked} />
        </View>

        {item?.createdBy || item?.checkedBy ? (
          <View className="gap-0.5">
            {item.createdBy ? (
              <Text tone="muted" variant="bodyS">{`Hinzugefügt von ${personName(item.createdBy, myId)}`}</Text>
            ) : null}
            {item.checked && item.checkedBy ? (
              <Text tone="muted" variant="bodyS">{`Abgehakt von ${personName(item.checkedBy, myId)}`}</Text>
            ) : null}
          </View>
        ) : null}

        <View className="flex-row gap-2 pt-1">
          <Button onPress={() => item && onDelete(item)} style={{ flex: 1 }} variant="danger-soft">
            Löschen
          </Button>
          <Button onPress={save} style={{ flex: 2 }}>
            Speichern
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
