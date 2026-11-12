import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, typography } from "../../theme/tokens";
import { ShoppingItem, ShoppingList } from "../../types";
import { sectionCountLabel, sortItems } from "../../utils/shopping";
import { ChevronDown, Plus, Trash2 } from "../ui/icons";
import { ShoppingCheckboxPlaceholder } from "./ShoppingCheckbox";
import { ShoppingRow } from "./ShoppingRow";

type ShoppingSectionProps = {
  adding: boolean;
  collapsed: boolean;
  color: string;
  editingId: string | null;
  list: ShoppingList;
  onAdd: (list: ShoppingList, text: string) => void;
  onClear: (list: ShoppingList) => void;
  onCommit: (item: ShoppingItem, text: string) => void;
  onDetails: (item: ShoppingItem) => void;
  onEndAdd: () => void;
  onEndEdit: () => void;
  onMark: (item: ShoppingItem) => void;
  onStartAdd: (list: ShoppingList) => void;
  onStartEdit: (item: ShoppingItem) => void;
  onToggle: (item: ShoppingItem) => void;
  onToggleCollapse: (list: ShoppingList) => void;
};

/** One market: header with collapse and clear, its items, and an add row at the bottom. */
export function ShoppingSection({
  adding,
  collapsed,
  color,
  editingId,
  list,
  onAdd,
  onClear,
  onCommit,
  onDetails,
  onEndAdd,
  onEndEdit,
  onMark,
  onStartAdd,
  onStartEdit,
  onToggle,
  onToggleCollapse
}: ShoppingSectionProps) {
  const colors = useThemeColors();
  const empty = list.items.length === 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={`${list.name}, ${sectionCountLabel(list)}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: !collapsed }}
          onPress={() => onToggleCollapse(list)}
          style={({ pressed }) => [styles.headerToggle, pressed && styles.pressed]}
        >
          <View style={styles.chevron}>
            <ChevronDown color={colors.muted} size={16} style={collapsed ? styles.chevronCollapsed : undefined} />
          </View>
          <View style={[styles.square, { backgroundColor: color }]} />
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {list.name}
          </Text>
          <Text numberOfLines={1} style={[styles.count, { color: colors.muted }]}>
            {sectionCountLabel(list)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel={`${list.name} leeren`}
          accessibilityRole="button"
          disabled={empty}
          hitSlop={4}
          onPress={() => onClear(list)}
          style={({ pressed }) => [styles.trash, (pressed || empty) && styles.pressed, empty && styles.disabled]}
        >
          <Trash2 color={colors.dangerText} size={18} />
        </Pressable>
      </View>

      {!collapsed ? (
        <View>
          {sortItems(list.items).map((item) => (
            <ShoppingRow
              editing={editingId === item.id}
              item={item}
              key={item.id}
              onCommit={onCommit}
              onDetails={onDetails}
              onEndEdit={onEndEdit}
              onMark={onMark}
              onStartEdit={onStartEdit}
              onToggle={onToggle}
            />
          ))}

          {adding ? (
            <AddRow onAdd={(text) => onAdd(list, text)} onEnd={onEndAdd} />
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => onStartAdd(list)}
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            >
              <View style={styles.addIcon}>
                <Plus color={colors.muted} size={18} />
              </View>
              <Text style={[styles.addLabel, { color: colors.muted }]}>Eintrag hinzufügen</Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Stays open after Enter, so several items can be typed one after another. */
function AddRow({ onAdd, onEnd }: { onAdd: (text: string) => void; onEnd: () => void }) {
  const colors = useThemeColors();
  const [text, setText] = useState("");

  const submit = () => {
    if (text.trim()) onAdd(text);
    setText("");
  };

  const end = () => {
    if (text.trim()) onAdd(text);
    onEnd();
  };

  return (
    <View style={styles.addRow}>
      <ShoppingCheckboxPlaceholder />
      <TextInput
        accessibilityLabel="Neuer Eintrag"
        autoFocus
        maxLength={160}
        onBlur={end}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder="Eintrag, z. B. 2x Milch"
        placeholderTextColor={colors.muted}
        returnKeyType="next"
        style={[styles.input, { backgroundColor: colors.input, color: colors.text }]}
        submitBehavior="submit"
        value={text}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  addButton: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 2,
    marginHorizontal: 4,
    minHeight: 44,
    paddingHorizontal: 4
  },
  addIcon: {
    alignItems: "center",
    width: 40
  },
  addLabel: {
    ...typography.body
  },
  addRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2,
    marginHorizontal: 4,
    minHeight: 48,
    paddingLeft: 4,
    paddingRight: 8
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 4
  },
  chevron: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 32
  },
  chevronCollapsed: {
    transform: [{ rotate: "-90deg" }]
  },
  count: {
    ...typography.meta,
    flex: 1,
    marginLeft: 6,
    minWidth: 0
  },
  disabled: {
    opacity: 0.35
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
    paddingLeft: 4,
    paddingRight: 4
  },
  headerToggle: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    minHeight: 44,
    minWidth: 0
  },
  input: {
    ...typography.body,
    borderRadius: 8,
    flex: 1,
    height: 40,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 0
  },
  pressed: {
    opacity: 0.6
  },
  square: {
    borderRadius: 3,
    height: 10,
    marginRight: 8,
    width: 10
  },
  title: {
    ...typography.section,
    flexShrink: 1
  },
  trash: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 44,
    justifyContent: "center",
    width: 44
  }
});
