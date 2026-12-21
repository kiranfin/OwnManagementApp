import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { FileText } from "../ui/icons";
import { TodoCheck } from "../ui/Checkbox";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { laneName, laneTone } from "./lanes";
import { SourceBadge, SourceIcon } from "./SourceBadge";
import { hasTodoBadges, TodoBadges } from "./TodoBadges";
import { GroupKey, whenLabel } from "./todoGroups";

type TodoListRowProps = {
  done?: boolean;
  group?: GroupKey;
  onOpen: () => void;
  onToggle: () => void;
  todo: Todo;
};

/** One todo in a ListGroup: check, title with time, repeat and subtask badges or note hint, lane tag. Device calendar entries and matches are read only. */
export function TodoListRow({ done, group = "none", onOpen, onToggle, todo }: TodoListRowProps) {
  const tokens = useTokens();
  const overdue = group === "overdue";
  const when = done ? "" : whenLabel(todo, group);
  const badges = hasTodoBadges(todo);

  return (
    <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-1 bg-surface pl-1 pr-4 active:bg-surface-sunken" onPress={onOpen}>
      {todo.source ? (
        <View className="size-11 items-center justify-center">
          <SourceIcon color={todo.color} source={todo.source} />
        </View>
      ) : (
        <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={Boolean(done)} onPress={onToggle} overdue={overdue} />
      )}
      <View className="min-w-0 flex-1 gap-0.5 py-2.5">
        <Text className={done ? "line-through" : ""} numberOfLines={1} tone={done ? "muted" : "ink"} variant="body">
          {todo.title}
        </Text>
        {when || todo.source || badges ? (
          <View className="flex-row items-center gap-1.5">
            {when ? (
              <Text numberOfLines={1} tone={overdue ? "danger" : "muted"} variant="bodyS">
                {when}
              </Text>
            ) : null}
            {todo.source ? <SourceBadge color={todo.color} source={todo.source} /> : null}
            <TodoBadges todo={todo} />
          </View>
        ) : null}
        {!when && !badges && !done && todo.description ? (
          <View className="flex-row items-center gap-1">
            <FileText color={tokens.inkMuted} size={14} />
            <Text tone="muted" variant="bodyS">
              Hat Notizen
            </Text>
          </View>
        ) : null}
      </View>
      {todo.source || done ? null : (
        <View className="self-center">
          <Tag label={laneName(todo.priorityLane)} tone={laneTone(todo.priorityLane)} />
        </View>
      )}
    </Pressable>
  );
}
