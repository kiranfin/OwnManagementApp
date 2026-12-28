import { Pressable, ScrollView, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane, Todo } from "../../types";
import { formatClock } from "../../utils/todoDates";
import { formatDayRange } from "../../utils/todoRange";
import { TodoCheck } from "../ui/Checkbox";
import { Dialog } from "../ui/Dialog";
import { IconButton } from "../ui/IconButton";
import { CheckCircle2, Clock, Plus, Repeat, X } from "../ui/icons";
import { Input } from "../ui/Input";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { laneName, laneTone } from "./lanes";
import { SourceBadge, SourceIcon } from "./SourceBadge";
import { SwipeableTodoRow } from "./SwipeableTodoRow";
import { TodoBadges } from "./TodoBadges";
import { dayTitle, daySummary, useDayQuickAdd } from "./useDayQuickAdd";

type TodoDayModalProps = {
  day: Date | null;
  defaultLane: PriorityLane;
  onClose: () => void;
  onCreate: (input: CreateTodoInput, onCreated: () => void) => void;
  onDelete: (todo: Todo) => void;
  /** Fires once the modal is fully dismissed (iOS needs this before another modal can open). */
  onDismiss?: () => void;
  onMoveToTomorrow: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  todos: Todo[];
  visible: boolean;
};

function timeRange(todo: Todo) {
  if (!todo.startAt) return "";
  const range = formatDayRange(todo);
  if (range) return range;
  if (todo.allDay) return "Ganztägig";
  const start = formatClock(todo.startAt);
  return todo.endAt ? `${start} – ${formatClock(todo.endAt)}` : start;
}

/** Centered popup with every todo of one calendar day plus a quick-add line for that day. */
export function TodoDayModal({
  day,
  defaultLane,
  onClose,
  onCreate,
  onDelete,
  onDismiss,
  onMoveToTomorrow,
  onOpen,
  onToggle,
  todos,
  visible
}: TodoDayModalProps) {
  const tokens = useTokens();
  const { add, canAdd, draft, repeatHint, setDraft } = useDayQuickAdd(day, defaultLane, onCreate, visible);

  if (!day) return null;

  return (
    <Dialog className="max-h-[80%] w-[90%]" onClose={onClose} onDismiss={onDismiss} visible={visible}>
      <View className="flex-row items-start gap-3 pl-1">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text variant="h4">{dayTitle(day)}</Text>
          <Text tone="muted" variant="bodyS">
            {daySummary(day, todos)}
          </Text>
        </View>
        <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
      </View>

      <ScrollView className="grow-0 shrink" contentContainerStyle={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {todos.length === 0 ? (
          <View className="items-center gap-2 py-6">
            <CheckCircle2 color={tokens.inkFaint} size={30} />
            <Text tone="muted" variant="body">
              Keine Todos an diesem Tag.
            </Text>
          </View>
        ) : (
          <View className="overflow-hidden rounded-md border border-line">
            {todos.map((todo, index) => {
              const done = todo.status === "DONE";

              return (
                <View className={index > 0 ? "border-t border-line" : ""} key={todo.id}>
                  <SwipeableTodoRow
                    disabled={Boolean(todo.source)}
                    onComplete={() => onToggle(todo)}
                    onDelete={() => onDelete(todo)}
                    onTomorrow={done ? undefined : () => onMoveToTomorrow(todo)}
                    reopen={done}
                  >
                    <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-1 bg-surface pl-1 pr-3 active:bg-surface-sunken" onPress={() => onOpen(todo)}>
                      {todo.source ? (
                        <View className="size-11 items-center justify-center">
                          <SourceIcon color={todo.color} source={todo.source} />
                        </View>
                      ) : (
                        <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={done} onPress={() => onToggle(todo)} />
                      )}
                      <View className="min-w-0 flex-1 gap-1 py-2.5">
                        <Text className={done ? "line-through" : ""} numberOfLines={2} tone={done ? "muted" : "ink"} variant="body">
                          {todo.title}
                        </Text>
                        <View className="flex-row items-center gap-2.5">
                          <View className="flex-row items-center gap-1">
                            <Clock color={tokens.inkMuted} size={12} />
                            <Text tabular tone="muted" variant="caption">
                              {timeRange(todo)}
                            </Text>
                          </View>
                          {todo.source ? <SourceBadge color={todo.color} source={todo.source} /> : <Tag label={laneName(todo.priorityLane)} tone={laneTone(todo.priorityLane)} />}
                          <TodoBadges todo={todo} />
                        </View>
                      </View>
                    </Pressable>
                  </SwipeableTodoRow>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {repeatHint ? (
        <View className="flex-row items-center gap-1.5 self-start rounded-full bg-accent-soft px-3 py-1.5">
          <Repeat color={tokens.accentText} size={14} />
          <Text tone="accent" variant="labelS">
            {repeatHint}
          </Text>
        </View>
      ) : null}

      <View className="flex-row items-center gap-2 rounded-md bg-surface-sunken py-1.5 pl-3.5 pr-1.5">
        <Input
          accessibilityLabel="Schnell hinzufügen"
          blurOnSubmit={false}
          className="flex-1 py-2 text-base text-ink"
          onChangeText={setDraft}
          onSubmitEditing={add}
          placeholder="Todo hinzufügen, z. B. Arzt 14 Uhr"
          placeholderTextColor={tokens.inkMuted}
          returnKeyType="done"
          value={draft}
        />
        <Pressable
          accessibilityLabel="Todo an diesem Tag hinzufügen"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canAdd }}
          className={`size-11 items-center justify-center rounded-sm ${canAdd ? "bg-accent active:opacity-70" : "bg-line"}`}
          disabled={!canAdd}
          onPress={add}
        >
          <Plus color={canAdd ? tokens.onAccent : tokens.inkMuted} size={20} />
        </Pressable>
      </View>
    </Dialog>
  );
}
