import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { typography } from "../../theme/tokens";
import { ShoppingItem } from "../../types";
import { itemMeta } from "../../utils/shopping";
import { SlidersHorizontal, Star } from "../ui/icons";
import { ShoppingCheckbox } from "./ShoppingCheckbox";

type ShoppingRowProps = {
  editing: boolean;
  item: ShoppingItem;
  /** Saves the typed text. Empty text deletes the item. */
  onCommit: (item: ShoppingItem, text: string) => void;
  onDetails: (item: ShoppingItem) => void;
  onEndEdit: () => void;
  onMark: (item: ShoppingItem) => void;
  onStartEdit: (item: ShoppingItem) => void;
  onToggle: (item: ShoppingItem) => void;
};

/** One item. Tapping the text edits it right in the row, like a Notion todo. */
export function ShoppingRow({ editing, item, onCommit, onDetails, onEndEdit, onMark, onStartEdit, onToggle }: ShoppingRowProps) {
  const colors = useThemeColors();
  const [text, setText] = useState(item.name);
  const committed = useRef(false);

  useEffect(() => {
    if (!editing) return;
    setText(item.name);
    committed.current = false;
  }, [editing]);

  const commit = () => {
    if (committed.current) return;
    committed.current = true;
    onCommit(item, text);
    onEndEdit();
  };

  const openDetails = () => {
    commit();
    onDetails(item);
  };

  const highlighted = item.marked && !item.checked;
  const meta = itemMeta(item);

  return (
    <View style={[styles.row, highlighted && { backgroundColor: colors.warningSoft }]}>
      <ShoppingCheckbox
        checked={item.checked}
        label={item.checked ? `${item.name} wieder offen` : `${item.name} abhaken`}
        onPress={() => onToggle(item)}
      />

      {editing ? (
        <>
          <TextInput
            accessibilityLabel="Eintrag bearbeiten"
            autoFocus
            maxLength={160}
            onBlur={commit}
            onChangeText={setText}
            onSubmitEditing={commit}
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            selectTextOnFocus={false}
            style={[styles.input, { backgroundColor: colors.input, color: colors.text }]}
            value={text}
          />
          <Pressable
            accessibilityLabel="Details bearbeiten"
            accessibilityRole="button"
            hitSlop={4}
            onPress={openDetails}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <SlidersHorizontal color={colors.textSoft} size={18} />
          </Pressable>
        </>
      ) : (
        <>
          <Pressable
            accessibilityHint="Lange drücken öffnet die Details"
            accessibilityLabel={`${item.name} bearbeiten`}
            accessibilityRole="button"
            onLongPress={() => onDetails(item)}
            onPress={() => onStartEdit(item)}
            style={({ pressed }) => [styles.text, pressed && styles.pressed]}
          >
            <Text
              style={[
                styles.name,
                { color: item.checked ? colors.muted : colors.text },
                highlighted && styles.nameMarked,
                item.checked && styles.done
              ]}
            >
              {item.name}
            </Text>
            {meta ? (
              <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
                {meta}
              </Text>
            ) : null}
          </Pressable>
          {!item.checked ? (
            <Pressable
              accessibilityLabel={item.marked ? `${item.name} nicht mehr markieren` : `${item.name} markieren`}
              accessibilityRole="button"
              accessibilityState={{ selected: item.marked }}
              hitSlop={4}
              onPress={() => onMark(item)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Star
                color={item.marked ? colors.warning : colors.muted}
                fill={item.marked ? colors.warning : "transparent"}
                size={19}
              />
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  done: {
    textDecorationLine: "line-through"
  },
  iconButton: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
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
  meta: {
    ...typography.meta
  },
  name: {
    ...typography.body
  },
  nameMarked: {
    fontWeight: "600"
  },
  pressed: {
    opacity: 0.6
  },
  row: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 2,
    marginHorizontal: 4,
    minHeight: 48,
    paddingHorizontal: 4
  },
  text: {
    flex: 1,
    gap: 1,
    minWidth: 0,
    paddingVertical: 6
  }
});
