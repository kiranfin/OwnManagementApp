import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { ShoppingList } from "../../types";
import { marketColor, marketColors, nextMarketColor, sectionCountLabel } from "../../utils/shopping";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Field } from "../ui/Field";
import { ArrowDown, ArrowUp, Pencil } from "../ui/icons";
import { PrimaryButton } from "../ui/PrimaryButton";

type ShoppingMarketsSheetProps = {
  lists: ShoppingList[];
  onClose: () => void;
  onCreate: (name: string, color: string) => void;
  onRemove: (list: ShoppingList) => void;
  onReorder: (ids: string[]) => void;
  onUpdate: (list: ShoppingList, patch: { color: string; name: string }) => void;
  visible: boolean;
};

/** Order, rename, recolor, delete and add markets. The order is the order of the sections. */
export function ShoppingMarketsSheet({ lists, onClose, onCreate, onRemove, onReorder, onUpdate, visible }: ShoppingMarketsSheetProps) {
  const colors = useThemeColors();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string>(marketColors[0]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string>(marketColors[0]);

  useEffect(() => {
    if (!visible) return;
    setEditingId(null);
    setNewName("");
    setNewColor(nextMarketColor(lists));
  }, [visible]);

  const move = (index: number, direction: -1 | 1) => {
    const ids = lists.map((list) => list.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    onReorder(ids);
  };

  const startEdit = (list: ShoppingList, index: number) => {
    setEditingId(list.id);
    setEditName(list.name);
    setEditColor(marketColor(list, index));
  };

  const saveEdit = (list: ShoppingList) => {
    const name = editName.trim();
    if (!name) {
      Alert.alert("Name fehlt", "Bitte gib einen Namen ein.");
      return;
    }
    onUpdate(list, { color: editColor, name });
    setEditingId(null);
  };

  const confirmRemove = (list: ShoppingList) => {
    const count = list.items.length;
    Alert.alert(
      `${list.name} löschen?`,
      count ? `Der Markt und seine ${count} Einträge werden gelöscht.` : "Der Markt wird gelöscht.",
      [
        { style: "cancel", text: "Abbrechen" },
        {
          onPress: () => {
            setEditingId(null);
            onRemove(list);
          },
          style: "destructive",
          text: "Löschen"
        }
      ]
    );
  };

  const create = () => {
    const name = newName.trim();
    if (!name) return;
    onCreate(name, newColor);
    setNewName("");
    setNewColor(nextMarketColor([...lists, { color: newColor } as ShoppingList]));
  };

  return (
    <BottomSheet onClose={onClose} title="Märkte" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.meta, { color: colors.muted }]}>Sortiere die Märkte so, wie du durch die Läden gehst.</Text>

        {lists.length ? (
          <View style={[styles.list, { borderColor: colors.border }]}>
            {lists.map((list, index) => {
              const color = marketColor(list, index);
              const editing = editingId === list.id;

              return (
                <View key={list.id} style={index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }}>
                  <View style={styles.row}>
                    <View style={[styles.square, { backgroundColor: editing ? editColor : color }]} />
                    <Pressable
                      accessibilityLabel={`${list.name} bearbeiten`}
                      accessibilityRole="button"
                      onPress={() => (editing ? setEditingId(null) : startEdit(list, index))}
                      style={({ pressed }) => [styles.rowText, pressed && styles.pressed]}
                    >
                      <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                        {list.name}
                      </Text>
                      <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
                        {sectionCountLabel(list)}
                      </Text>
                    </Pressable>
                    <SmallButton disabled={index === 0} icon="up" label={`${list.name} nach oben`} onPress={() => move(index, -1)} />
                    <SmallButton
                      disabled={index === lists.length - 1}
                      icon="down"
                      label={`${list.name} nach unten`}
                      onPress={() => move(index, 1)}
                    />
                    <SmallButton icon="edit" label={`${list.name} bearbeiten`} onPress={() => (editing ? setEditingId(null) : startEdit(list, index))} />
                  </View>

                  {editing ? (
                    <View style={styles.editor}>
                      <Field label="Name" maxLength={120} onChangeText={setEditName} returnKeyType="done" value={editName} />
                      <Swatches onPick={setEditColor} value={editColor} />
                      <View style={styles.editorActions}>
                        <PrimaryButton onPress={() => confirmRemove(list)} style={styles.flexOne} variant="danger">
                          Löschen
                        </PrimaryButton>
                        <PrimaryButton onPress={() => saveEdit(list)} style={styles.flexTwo}>
                          Speichern
                        </PrimaryButton>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.newMarket}>
          <Field
            label="Neuer Markt"
            maxLength={120}
            onChangeText={setNewName}
            onSubmitEditing={create}
            placeholder="z. B. Edeka, Wochenmarkt"
            returnKeyType="done"
            value={newName}
          />
          <Swatches onPick={setNewColor} value={newColor} />
          <PrimaryButton disabled={!newName.trim()} onPress={create} variant="secondary">
            Markt hinzufügen
          </PrimaryButton>
        </View>

        <Text style={[styles.meta, { color: colors.muted }]}>Beim Löschen eines Marktes gehen seine Einträge mit.</Text>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function SmallButton({ disabled, icon, label, onPress }: { disabled?: boolean; icon: "down" | "edit" | "up"; label: string; onPress: () => void }) {
  const colors = useThemeColors();
  const Icon = icon === "up" ? ArrowUp : icon === "down" ? ArrowDown : Pencil;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={2}
      onPress={onPress}
      style={({ pressed }) => [styles.smallButton, (pressed || disabled) && styles.pressed, disabled && styles.disabled]}
    >
      <Icon color={colors.textSoft} size={17} />
    </Pressable>
  );
}

function Swatches({ onPick, value }: { onPick: (color: string) => void; value: string }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.swatches}>
      {marketColors.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            accessibilityLabel={`Farbe ${color}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            key={color}
            onPress={() => onPick(color)}
            style={[styles.swatchRing, { borderColor: selected ? color : "transparent" }]}
          >
            <View style={[styles.swatch, { backgroundColor: color }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingBottom: 28,
    paddingHorizontal: spacing.xl
  },
  disabled: {
    opacity: 0.3
  },
  editor: {
    gap: 14,
    paddingBottom: 14,
    paddingHorizontal: spacing.md
  },
  editorActions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  flexOne: {
    flex: 1
  },
  flexTwo: {
    flex: 2
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden"
  },
  meta: {
    ...typography.meta
  },
  name: {
    ...typography.body,
    fontWeight: "600"
  },
  newMarket: {
    gap: 12
  },
  pressed: {
    opacity: 0.6
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    minHeight: 60,
    paddingLeft: 14,
    paddingRight: 4
  },
  rowText: {
    flex: 1,
    gap: 1,
    marginLeft: 6,
    minWidth: 0,
    paddingVertical: 8
  },
  smallButton: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 36
  },
  square: {
    borderRadius: 4,
    height: 12,
    width: 12
  },
  swatch: {
    borderRadius: radius.full,
    flex: 1
  },
  swatchRing: {
    borderRadius: radius.full,
    borderWidth: 2,
    height: 38,
    padding: 3,
    width: 38
  },
  swatches: {
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
