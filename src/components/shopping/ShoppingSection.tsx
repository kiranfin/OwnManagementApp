import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ShoppingItem, ShoppingList } from "../../types";
import { sectionCountLabel, sortItems } from "../../utils/shopping";
import { ChevronDown, Pencil, Plus, Trash2, Users } from "../ui/icons";
import { Input } from "../ui/Input";
import { Text } from "../ui/Text";
import { ShoppingRow } from "./ShoppingRow";

type ShoppingSectionProps = {
  adding: boolean;
  collapsed: boolean;
  /** Identity color of the market (chosen by the user, stored as hex). */
  color: string;
  editingId: string | null;
  list: ShoppingList;
  onAdd: (list: ShoppingList, text: string) => void;
  onClear: (list: ShoppingList) => void;
  onCommit: (item: ShoppingItem, text: string) => void;
  onDetails: (item: ShoppingItem) => void;
  /** Opens the market sheet with this market ready to rename and recolor. */
  onEdit: (list: ShoppingList) => void;
  onEndAdd: () => void;
  onEndEdit: (item: ShoppingItem) => void;
  onMark: (item: ShoppingItem) => void;
  onStartAdd: (list: ShoppingList) => void;
  onStartEdit: (item: ShoppingItem) => void;
  onToggle: (item: ShoppingItem) => void;
  onToggleCollapse: (list: ShoppingList) => void;
};

/** One market: header with collapse, edit and clear, its items, and an add row at the bottom. */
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
  onEdit,
  onEndAdd,
  onEndEdit,
  onMark,
  onStartAdd,
  onStartEdit,
  onToggle,
  onToggleCollapse
}: ShoppingSectionProps) {
  const tokens = useTokens();
  const empty = list.items.length === 0;

  return (
    <View className="rounded-md border border-line bg-surface py-1">
      <View className="min-h-[52px] flex-row items-center px-1">
        <Pressable
          accessibilityLabel={`${list.name}, ${sectionCountLabel(list)}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: !collapsed }}
          className="min-h-11 min-w-0 flex-1 flex-row items-center active:opacity-70"
          onPress={() => onToggleCollapse(list)}
        >
          <View className="size-8 items-center justify-center">
            <ChevronDown color={tokens.inkMuted} size={16} style={collapsed ? { transform: [{ rotate: "-90deg" }] } : undefined} />
          </View>
          <View className="mr-2 size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
          <Text numberOfLines={1} className="shrink" variant="h5">
            {list.name}
          </Text>
          <Text className="ml-1.5 min-w-0 flex-1" numberOfLines={1} tone="muted" variant="bodyS">
            {sectionCountLabel(list)}
          </Text>
          {list.shared ? <Users accessibilityLabel="Geteilt" color={tokens.inkMuted} size={16} /> : null}
        </Pressable>
        <Pressable
          accessibilityLabel={`${list.name} bearbeiten`}
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full active:opacity-70"
          hitSlop={4}
          onPress={() => onEdit(list)}
        >
          <Pencil color={tokens.inkSoft} size={18} />
        </Pressable>
        <Pressable
          accessibilityLabel={`${list.name} leeren`}
          accessibilityRole="button"
          className={`size-11 items-center justify-center rounded-full active:opacity-70 ${empty ? "opacity-35" : ""}`}
          disabled={empty}
          hitSlop={4}
          onPress={() => onClear(list)}
        >
          <Trash2 color={tokens.dangerText} size={18} />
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
            <Pressable accessibilityRole="button" className="mx-1 min-h-11 flex-row items-center rounded-sm pl-0.5 active:opacity-70" onPress={() => onStartAdd(list)}>
              <View className="size-11 items-center justify-center">
                <Plus color={tokens.inkMuted} size={18} />
              </View>
              <Text tone="muted" variant="body">
                Eintrag hinzufügen
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Stays open after Enter, so several items can be typed one after another. */
function AddRow({ onAdd, onEnd }: { onAdd: (text: string) => void; onEnd: () => void }) {
  const tokens = useTokens();
  const [text, setText] = useState("");

  /** Typed but not added yet. A ref, so a blur and the removal of the row that follows it never add the text twice. */
  const pending = useRef("");

  const type = (next: string) => {
    pending.current = next;
    setText(next);
  };

  const submit = () => {
    const typed = pending.current;
    type("");
    if (typed.trim()) onAdd(typed);
  };

  // A tap on another row removes this one at once, without a blur event.
  const latestAdd = useRef(onAdd);
  latestAdd.current = onAdd;
  useEffect(
    () => () => {
      if (pending.current.trim()) latestAdd.current(pending.current);
      pending.current = "";
    },
    []
  );

  const end = () => {
    submit();
    onEnd();
  };

  return (
    <View className="mx-1 min-h-12 flex-row items-center pl-0.5 pr-2">
      <View className="size-11 items-center justify-center">
        <View className="size-[22px] rounded-xs border-2 border-dashed border-line-strong opacity-60" />
      </View>
      <Input
        accessibilityLabel="Neuer Eintrag"
        autoFocus
        className="mx-1 h-10 min-w-0 flex-1 rounded-xs bg-surface-sunken px-2.5 text-base text-ink"
        maxLength={160}
        onBlur={end}
        onChangeText={type}
        onSubmitEditing={submit}
        placeholder="Eintrag, z. B. 2x Milch"
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="next"
        submitBehavior="submit"
        value={text}
      />
    </View>
  );
}
