import { Pressable, View } from "react-native";
import { useTokens } from "../../../theme/useTokens";
import { Todo } from "../../../types";
import { CheckCircle2, ChevronDown, ChevronRight } from "../../ui/icons";
import { StateView } from "../../ui/StateView";
import { Text } from "../../ui/Text";
import { GroupKey, TodoGroup, whenLabel } from "../todoGroups";
import { DesktopTodoRow } from "./DesktopTodoRow";
import { OpenTodoMenu } from "./todoMenu";

type DesktopTodoListProps = {
  done: Todo[];
  groups: TodoGroup[];
  onMenu: OpenTodoMenu;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  onToggleDone: () => void;
  searching: boolean;
  selectedId: string | null;
  showDone: boolean;
};

function SectionTitle({ count, label, tone }: { count: number; label: string; tone: "danger" | "ink" | "muted" }) {
  return (
    <Text tone={tone} variant="labelS">
      {label}{" "}
      <Text tabular tone="muted" variant="bodyS">
        {count}
      </Text>
    </Text>
  );
}

/** The list view of Todos in the Windows app: one section per group, the finished todos folded away at the end. */
export function DesktopTodoList({ done, groups, onMenu, onOpen, onToggle, onToggleDone, searching, selectedId, showDone }: DesktopTodoListProps) {
  const tokens = useTokens();
  const FoldIcon = showDone ? ChevronDown : ChevronRight;

  const row = (todo: Todo, group: GroupKey) => (
    <DesktopTodoRow
      detail={todo.status === "DONE" ? "" : whenLabel(todo, group)}
      key={todo.id}
      onMenu={onMenu}
      onOpen={onOpen}
      onToggle={onToggle}
      overdue={group === "overdue"}
      selected={todo.id === selectedId}
      todo={todo}
    />
  );

  return (
    <View className="gap-1 pb-6">
      {groups.length === 0 ? (
        <StateView
          icon={CheckCircle2}
          message={searching ? "Probier einen anderen Suchbegriff." : "Mit Strg N legst du ein neues an."}
          title={searching ? "Nichts gefunden" : done.length ? "Alles erledigt" : "Keine Todos"}
        />
      ) : null}

      {groups.map((group) => (
        <View key={group.key}>
          <View className="border-b border-line px-2 pb-1.5 pt-3">
            <SectionTitle count={group.todos.length} label={group.label} tone={group.key === "overdue" ? "danger" : "ink"} />
          </View>
          {group.todos.map((todo) => row(todo, group.key))}
        </View>
      ))}

      {done.length ? (
        <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDone }} className="flex-row items-center gap-1.5 border-b border-line px-2 pb-1.5 pt-3" onPress={onToggleDone}>
            <FoldIcon color={tokens.inkMuted} size={16} />
            <SectionTitle count={done.length} label="Erledigt" tone="muted" />
          </Pressable>
          {showDone ? done.map((todo) => row(todo, "none")) : null}
        </View>
      ) : null}
    </View>
  );
}
