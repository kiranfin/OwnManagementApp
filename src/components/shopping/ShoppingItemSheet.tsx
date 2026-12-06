import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { ShoppingItemPatch } from "../../api/shopping.api";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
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
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Chip } from "../ui/Chip";
import { Field } from "../ui/Field";
import { Minus, Plus, Star } from "../ui/icons";
import { Button } from "../ui/Button";
import { fonts } from "../../theme/fonts";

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
  const colors = useThemeColors();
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
      Alert.alert("Name fehlt", "Bitte gib einen Namen ein.");
      return;
    }

    const quantity = amount !== null ? formatQuantity(amount, unit) : freeQuantity;
    const patch: ShoppingItemPatch = { marked, name: trimmed, note: note.trim() || null, quantity: quantity || null };
    if (listId && listId !== item.shoppingListId) patch.shoppingListId = listId;
    onSave(item, patch);
  };

  return (
    <BottomSheet onClose={onClose} title="Eintrag bearbeiten" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <Field label="Name" maxLength={160} onChangeText={setName} placeholder="Name" returnKeyType="done" value={name} />

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSoft }]}>Menge</Text>
          <View style={styles.quantityRow}>
            <View style={[styles.stepper, { backgroundColor: colors.input }]}>
              <Pressable
                accessibilityLabel="Weniger"
                accessibilityRole="button"
                disabled={amount === null}
                onPress={less}
                style={({ pressed }) => [styles.stepButton, (pressed || amount === null) && styles.pressed]}
              >
                <Minus color={colors.textSoft} size={18} />
              </Pressable>
              <Text style={[styles.amount, { color: colors.text }]}>{amount === null ? "–" : formatAmount(amount)}</Text>
              <Pressable
                accessibilityLabel="Mehr"
                accessibilityRole="button"
                onPress={more}
                style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
              >
                <Plus color={colors.textSoft} size={18} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.units} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
              {quantityUnits.map((option) => (
                <Chip active={amount !== null && option === unit} key={option} label={option} onPress={() => pickUnit(option)} />
              ))}
            </ScrollView>
          </View>
          {freeQuantity ? (
            <Text style={[styles.hint, { color: colors.muted }]}>{`Bisher: ${freeQuantity}. Plus oder eine Einheit ersetzt das.`}</Text>
          ) : null}
        </View>

        <Field label="Notiz" maxLength={300} onChangeText={setNote} placeholder="z. B. Marke, Sorte" returnKeyType="done" value={note} />

        {lists.length > 1 ? (
          <View style={styles.group}>
            <Text style={[styles.label, { color: colors.textSoft }]}>Markt</Text>
            <View style={styles.markets}>
              {lists.map((list, index) => (
                <Chip
                  active={list.id === listId}
                  dotColor={marketColor(list, index)}
                  key={list.id}
                  label={list.name}
                  onPress={() => setListId(list.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={[styles.markRow, { backgroundColor: colors.input }]}>
          <View style={[styles.markIcon, { backgroundColor: colors.warningSoft }]}>
            <Star color={colors.warning} fill={marked ? colors.warning : "transparent"} size={20} />
          </View>
          <View style={styles.markText}>
            <Text style={[styles.markTitle, { color: colors.text }]}>Markieren</Text>
            <Text style={[styles.hint, { color: colors.muted }]}>Steht ganz oben und ist hervorgehoben</Text>
          </View>
          <Switch
            accessibilityLabel="Markieren"
            ios_backgroundColor={colors.border}
            onValueChange={setMarked}
            thumbColor={colors.onAccent}
            trackColor={{ false: colors.border, true: colors.accent }}
            value={marked}
          />
        </View>

        <View style={styles.actions}>
          <Button onPress={() => item && onDelete(item)} style={styles.deleteButton} variant="danger">
            Löschen
          </Button>
          <Button onPress={save} style={styles.saveButton}>
            Speichern
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingTop: spacing.xs
  },
  amount: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    minWidth: 36,
    textAlign: "center"
  },
  content: {
    gap: 18,
    paddingBottom: 28,
    paddingHorizontal: spacing.xl
  },
  deleteButton: {
    flex: 1
  },
  group: {
    gap: 6
  },
  hint: {
    ...typography.meta
  },
  label: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  markets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  markIcon: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  markRow: {
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  markText: {
    flex: 1,
    gap: 1,
    minWidth: 0
  },
  markTitle: {
    ...typography.body,
    fontFamily: fonts.semibold
  },
  pressed: {
    opacity: 0.5
  },
  quantityRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  saveButton: {
    flex: 2
  },
  stepButton: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
  },
  stepper: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    height: 44
  },
  units: {
    gap: 6
  }
});
