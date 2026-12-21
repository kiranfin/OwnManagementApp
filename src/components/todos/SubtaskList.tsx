import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Checkbox } from "../ui/Checkbox";
import { IconButton } from "../ui/IconButton";
import { ArrowDown, ArrowUp, Plus, X } from "../ui/icons";
import { Input, InputRef } from "../ui/Input";
import { Text } from "../ui/Text";

/** The backend keeps at most this many subtasks per todo. */
export const MAX_SUBTASKS = 30;

/** One row of the list. `id` is the subtask id, or the index while the todo is still being created. */
export type SubtaskEntry = { done: boolean; id: string; title: string };

type SubtaskListProps = {
  entries: SubtaskEntry[];
  onAdd: (title: string) => void;
  onMove: (entry: SubtaskEntry, direction: -1 | 1) => void;
  onRemove: (entry: SubtaskEntry) => void;
  onRename: (entry: SubtaskEntry, title: string) => void;
  /** Without it the rows show a bullet instead of a checkbox (a todo that is not saved yet has nothing to tick). */
  onToggle?: (entry: SubtaskEntry) => void;
};

/**
 * Checklist of a todo: tick, rename in place, remove, reorder in the "Sortieren" mode and an add row that stays open
 * for the next entry. Rows are 44px high so every target is large enough.
 */
export function SubtaskList({ entries, onAdd, onMove, onRemove, onRename, onToggle }: SubtaskListProps) {
  const [sorting, setSorting] = useState(false);
  const done = entries.filter((entry) => entry.done).length;
  const canSort = entries.length > 1;

  return (
    <View className="gap-2.5">
      <View className="min-h-6 flex-row items-center gap-2">
        <Text tone="soft" variant="labelS">
          Unteraufgaben
        </Text>
        {onToggle && entries.length ? (
          <Text tabular tone="muted" variant="caption">
            {`${done}/${entries.length}`}
          </Text>
        ) : null}
        <View className="flex-1" />
        {canSort ? (
          <Pressable accessibilityRole="button" className="min-h-11 justify-center px-1 active:opacity-70" hitSlop={4} onPress={() => setSorting((value) => !value)}>
            <Text tone="accent" variant="labelS">
              {sorting ? "Fertig" : "Sortieren"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {entries.map((entry, index) => (
          <SubtaskRow
            entry={entry}
            first={index === 0}
            key={entry.id}
            last={index === entries.length - 1}
            onMove={onMove}
            onRemove={onRemove}
            onRename={onRename}
            onToggle={onToggle}
            sorting={sorting && canSort}
          />
        ))}
        <AddSubtaskRow divider={entries.length > 0} full={entries.length >= MAX_SUBTASKS} onAdd={onAdd} />
      </View>
    </View>
  );
}

type SubtaskRowProps = Omit<SubtaskListProps, "entries" | "onAdd"> & { entry: SubtaskEntry; first: boolean; last: boolean; sorting: boolean };

function SubtaskRow({ entry, first, last, onMove, onRemove, onRename, onToggle, sorting }: SubtaskRowProps) {
  const tokens = useTokens();
  const [draft, setDraft] = useState(entry.title);

  useEffect(() => setDraft(entry.title), [entry.title]);

  // An emptied title keeps the old one, removing goes through the x.
  const commit = () => {
    const clean = draft.trim();
    if (clean && clean !== entry.title) onRename(entry, clean);
    else setDraft(entry.title);
  };

  return (
    <View className={`min-h-11 flex-row items-center pr-1 ${first ? "" : "border-t border-line"}`}>
      {onToggle ? (
        <Checkbox accessibilityLabel={entry.title} checked={entry.done} onChange={() => onToggle(entry)} />
      ) : (
        <View className="size-11 items-center justify-center">
          <View className="size-1.5 rounded-full bg-ink-muted" />
        </View>
      )}
      <Input
        accessibilityLabel={`Unteraufgabe ${entry.title}`}
        className={`min-w-0 flex-1 py-2.5 text-base ${entry.done ? "text-ink-muted line-through" : "text-ink"}`}
        editable={!sorting}
        onBlur={commit}
        onChangeText={setDraft}
        onSubmitEditing={commit}
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="done"
        value={draft}
      />
      {sorting ? (
        <>
          <IconButton accessibilityLabel={`${entry.title} nach oben`} disabled={first} icon={ArrowUp} onPress={() => onMove(entry, -1)} size={18} tone="plain" />
          <IconButton accessibilityLabel={`${entry.title} nach unten`} disabled={last} icon={ArrowDown} onPress={() => onMove(entry, 1)} size={18} tone="plain" />
        </>
      ) : (
        <IconButton accessibilityLabel={`${entry.title} entfernen`} icon={X} onPress={() => onRemove(entry)} size={18} tone="plain" />
      )}
    </View>
  );
}

function AddSubtaskRow({ divider, full, onAdd }: { divider: boolean; full: boolean; onAdd: (title: string) => void }) {
  const tokens = useTokens();
  const [draft, setDraft] = useState("");
  const input = useRef<InputRef>(null);

  const add = () => {
    if (!draft.trim()) return;
    onAdd(draft.trim());
    setDraft("");
  };

  if (full) {
    return (
      <View className={`min-h-11 justify-center px-4 ${divider ? "border-t border-line" : ""}`}>
        <Text tone="muted" variant="bodyS">
          {`Höchstens ${MAX_SUBTASKS} Unteraufgaben`}
        </Text>
      </View>
    );
  }

  return (
    <View className={`min-h-11 flex-row items-center ${divider ? "border-t border-line" : ""}`}>
      <IconButton
        accessibilityLabel={draft.trim() ? "Unteraufgabe speichern" : "Neue Unteraufgabe"}
        icon={Plus}
        onPress={() => (draft.trim() ? add() : input.current?.focus())}
        size={18}
        tone="plain"
      />
      <Input
        accessibilityLabel="Unteraufgabe hinzufügen"
        blurOnSubmit={false}
        className="min-w-0 flex-1 py-2.5 pr-4 text-base text-ink"
        onChangeText={setDraft}
        onSubmitEditing={add}
        placeholder="Unteraufgabe hinzufügen"
        placeholderTextColor={tokens.inkMuted}
        ref={input}
        returnKeyType="next"
        value={draft}
      />
    </View>
  );
}
