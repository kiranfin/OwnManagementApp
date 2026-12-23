import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { ShoppingItem } from "../../types";
import { itemMeta } from "../../utils/shopping";
import { Checkbox } from "../ui/Checkbox";
import { SlidersHorizontal, Star } from "../ui/icons";
import { Input } from "../ui/Input";
import { Text } from "../ui/Text";
import { Avatar } from "../ui/Avatar";

type ShoppingRowProps = {
  editing: boolean;
  item: ShoppingItem;
  /** Saves the typed text. Empty text deletes the item. */
  onCommit: (item: ShoppingItem, text: string) => void;
  onDetails: (item: ShoppingItem) => void;
  onEndEdit: (item: ShoppingItem) => void;
  onMark: (item: ShoppingItem) => void;
  onStartEdit: (item: ShoppingItem) => void;
  onToggle: (item: ShoppingItem) => void;
};

/** One item. Tapping the text edits it right in the row, like a Notion todo. */
export function ShoppingRow({ editing, item, onCommit, onDetails, onEndEdit, onMark, onStartEdit, onToggle }: ShoppingRowProps) {
  const tokens = useTokens();
  const myId = useAuthStore((auth) => auth.user?.id);
  const [text, setText] = useState(item.name);
  const committed = useRef(false);

  useEffect(() => {
    if (!editing) return;
    setText(item.name);
    committed.current = false;
  }, [editing, item.name]);

  const commit = () => {
    if (committed.current) return;
    committed.current = true;
    onCommit(item, text);
    onEndEdit(item);
  };

  // A tap on another row (or its details) ends the edit without a blur event, because the input is gone at once.
  const latestCommit = useRef(commit);
  latestCommit.current = commit;
  useEffect(() => {
    if (!editing) return undefined;
    return () => latestCommit.current();
  }, [editing]);

  const openDetails = () => {
    commit();
    onDetails(item);
  };

  const highlighted = item.marked && !item.checked;
  const meta = itemMeta(item);
  // Who wrote it down (or ticked it off) when that was the other person. Own items carry no marker.
  const other = item.checked ? item.checkedBy : item.createdBy;
  const badge = other && other.id !== myId ? other : null;

  return (
    <View className={`mx-1 min-h-12 flex-row items-center rounded-sm pl-0.5 ${highlighted ? "bg-warning-soft" : ""}`}>
      <Checkbox accessibilityLabel={item.checked ? `${item.name} wieder offen` : `${item.name} abhaken`} checked={item.checked} onChange={() => onToggle(item)} />

      {editing ? (
        <>
          <Input
            accessibilityLabel="Eintrag bearbeiten"
            autoFocus
            className="mx-1 h-10 min-w-0 flex-1 rounded-xs bg-surface-sunken px-2.5 text-base text-ink"
            maxLength={160}
            onBlur={commit}
            onChangeText={setText}
            onSubmitEditing={commit}
            placeholderTextColor={tokens.inkMuted}
            returnKeyType="done"
            value={text}
          />
          <Pressable accessibilityLabel="Details bearbeiten" accessibilityRole="button" className="size-11 items-center justify-center active:opacity-70" hitSlop={4} onPress={openDetails}>
            <SlidersHorizontal color={tokens.inkSoft} size={18} />
          </Pressable>
        </>
      ) : (
        <>
          <Pressable
            accessibilityHint="Lange drücken öffnet die Details"
            accessibilityLabel={`${item.name} bearbeiten`}
            accessibilityRole="button"
            className="min-w-0 flex-1 gap-px py-1.5 active:opacity-70"
            onLongPress={() => onDetails(item)}
            onPress={() => onStartEdit(item)}
          >
            <Text className={item.checked ? "line-through" : ""} tone={item.checked ? "muted" : "ink"} variant={highlighted ? "label" : "body"}>
              {item.name}
            </Text>
            {meta ? (
              <Text numberOfLines={1} tone="muted" variant="bodyS">
                {meta}
              </Text>
            ) : null}
          </Pressable>
          {badge ? <Avatar person={badge} size={24} /> : null}
          {!item.checked ? (
            <Pressable
              accessibilityLabel={item.marked ? `${item.name} nicht mehr markieren` : `${item.name} markieren`}
              accessibilityRole="button"
              accessibilityState={{ selected: item.marked }}
              className="size-11 items-center justify-center active:opacity-70"
              hitSlop={4}
              onPress={() => onMark(item)}
            >
              <Star color={item.marked ? tokens.warning : tokens.inkMuted} fill={item.marked ? tokens.warning : "transparent"} size={19} />
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}
