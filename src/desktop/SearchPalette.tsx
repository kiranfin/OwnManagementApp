import { useEffect, useId, useState } from "react";
import { NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, TextInputKeyPressEventData, View } from "react-native";
import { detailFormToCreate, quickTodoForm } from "../components/todos/todoForm";
import { Search } from "../components/ui/icons";
import { Input } from "../components/ui/Input";
import { Text } from "../components/ui/Text";
import { useTodoActions } from "../hooks/useTodoActions";
import { useTodos } from "../hooks/useTodos";
import { useModuleLayoutStore } from "../store/moduleLayout.store";
import { showToast } from "../store/toast.store";
import { useTokens } from "../theme/useTokens";
import { useEscape } from "./escape";
import { SearchEntry, searchGroups, SearchTarget } from "./searchEntries";
import { SearchRow } from "./SearchRow";

type SearchPaletteProps = {
  onClose: () => void;
  onSelect: (target: SearchTarget) => void;
};

/** The query, the results for it and which one is marked. Arrow keys move the mark around the list. */
function useSearch() {
  const [query, setQuery] = useState("");
  const [marked, setMarked] = useState(0);
  const hidden = useModuleLayoutStore((state) => state.hidden);
  const todos = useTodos();
  const groups = searchGroups(query, { hidden, todos: todos.data ?? [] });
  const entries = groups.flatMap((group) => group.entries);
  const index = Math.min(marked, Math.max(entries.length - 1, 0));

  const type = (text: string) => {
    setQuery(text);
    setMarked(0);
  };
  const move = (step: number) => setMarked(entries.length ? (index + step + entries.length) % entries.length : 0);

  return { entries, groups, index, move, query, setMarked, type };
}

/**
 * The search of the Windows app (Strg K): finds actions, modules and todos. Enter opens the marked entry, or turns a text
 * that matches nothing into a new todo.
 */
export function SearchPalette({ onClose, onSelect }: SearchPaletteProps) {
  const tokens = useTokens();
  const listId = useId();
  const actions = useTodoActions();
  const { entries, groups, index, move, query, setMarked, type } = useSearch();
  const rowId = (position: number) => `${listId}-${position}`;
  useEscape(true, onClose);

  useEffect(() => {
    document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: "nearest" });
  }, [index, listId]);

  const submit = () => {
    const entry: SearchEntry | undefined = entries[index];
    if (entry) return onSelect(entry.target);

    const form = quickTodoForm(query, "MAIN");
    if (!form.title) return;
    actions.create(detailFormToCreate(form));
    showToast({ text: `Todo „${form.title}“ angelegt` });
    onClose();
  };

  const onKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { key } = event.nativeEvent;
    if (key !== "ArrowDown" && key !== "ArrowUp") return;
    event.preventDefault();
    move(key === "ArrowDown" ? 1 : -1);
  };

  let position = 0;

  return (
    <View style={styles.root}>
      <Pressable accessibilityLabel="Suche schließen" focusable={false} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: tokens.scrim }]} />
      <View accessibilityViewIsModal aria-label="Suche" className="overflow-hidden rounded-md border border-line bg-surface shadow-lg" role="dialog" style={styles.card}>
        <View className="h-[52px] flex-row items-center gap-3 border-b border-line px-4">
          <Search color={tokens.inkMuted} size={18} />
          <Input
            accessibilityLabel="Suchen oder Befehl eingeben"
            autoFocus
            blurOnSubmit={false}
            className="h-full min-w-0 flex-1 text-base text-ink outline-none"
            onChangeText={type}
            onKeyPress={onKeyPress}
            onSubmitEditing={submit}
            placeholder="Suchen oder Befehl eingeben"
            placeholderTextColor={tokens.inkMuted}
            value={query}
          />
          <Text tone="muted" variant="caption">
            Esc
          </Text>
        </View>
        <ScrollView contentContainerClassName="p-2" keyboardShouldPersistTaps="handled">
          {groups.map((group) => (
            <View key={group.title}>
              <Text className="px-3 pb-1 pt-2" tone="muted" variant="caption">
                {group.title}
              </Text>
              {group.entries.map((entry) => {
                const own = position++;
                return <SearchRow active={own === index} entry={entry} id={rowId(own)} key={entry.id} onHover={() => setMarked(own)} onSelect={() => onSelect(entry.target)} />;
              })}
            </View>
          ))}
          {groups.length === 0 ? (
            <Text className="px-3 py-4" tone="muted" variant="bodyS">
              Nichts gefunden. Mit Enter wird daraus ein neues Todo.
            </Text>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { maxHeight: "70%", maxWidth: 600, width: "92%" },
  root: { alignItems: "center", bottom: 0, left: 0, paddingTop: 88, position: "fixed" as "absolute", right: 0, top: 0, zIndex: 30 }
});
