import { Pressable, View } from "react-native";
import { CreateTodoInput } from "../../../api/todos.api";
import { useTokens } from "../../../theme/useTokens";
import { PriorityLane, Todo } from "../../../types";
import { formatClock } from "../../../utils/todoDates";
import { formatDayRange } from "../../../utils/todoRange";
import { BottomSheetScrollView } from "../../ui/BottomSheet";
import { IconButton } from "../../ui/IconButton";
import { Plus, Repeat, X } from "../../ui/icons";
import { Input } from "../../ui/Input";
import { Text } from "../../ui/Text";
import { dayTitle, daySummary, useDayQuickAdd } from "../useDayQuickAdd";
import { DesktopTodoRow } from "./DesktopTodoRow";
import { OpenTodoMenu } from "./todoMenu";

type DayPanelBodyProps = {
  day: Date;
  defaultLane: PriorityLane;
  onClose: () => void;
  onCreate: (input: CreateTodoInput, onCreated: () => void) => void;
  onMenu: OpenTodoMenu;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  todos: Todo[];
};

const timeOf = (todo: Todo) => formatDayRange(todo) || (todo.allDay ? "Ganztägig" : todo.startAt ? formatClock(todo.startAt) : "");

/** What the side panel shows for a clicked day: its todos and a line that adds one to it. */
export function DayPanelBody({ day, defaultLane, onClose, onCreate, onMenu, onOpen, onToggle, todos }: DayPanelBodyProps) {
  const tokens = useTokens();
  const { add, canAdd, draft, repeatHint, setDraft } = useDayQuickAdd(day, defaultLane, onCreate);

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-3 pl-5 pr-3 pt-3">
        <Text className="min-w-0 flex-1" numberOfLines={1} variant="h5">
          {dayTitle(day)}
        </Text>
        <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} size={18} tone="sunken" />
      </View>
      <Text className="px-5 pb-2" tone="muted" variant="bodyS">
        {daySummary(day, todos)}
      </Text>

      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 16, paddingHorizontal: 12 }}>
        {todos.length === 0 ? (
          <Text className="px-2 py-4" tone="muted" variant="body">
            Keine Todos an diesem Tag.
          </Text>
        ) : (
          todos.map((todo) => <DesktopTodoRow compact detail={timeOf(todo)} key={todo.id} onMenu={onMenu} onOpen={onOpen} onToggle={onToggle} selected={false} todo={todo} />)
        )}
      </BottomSheetScrollView>

      <View className="gap-2 border-t border-line px-5 pb-4 pt-3">
        {repeatHint ? (
          <View className="flex-row items-center gap-1.5 self-start rounded-full bg-accent-soft px-3 py-1.5">
            <Repeat color={tokens.accentText} size={14} />
            <Text tone="accent" variant="labelS">
              {repeatHint}
            </Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-2 rounded-md bg-surface-sunken py-1 pl-3.5 pr-1">
          <Input
            accessibilityLabel="Todo an diesem Tag"
            autoFocus
            blurOnSubmit={false}
            className="min-w-0 flex-1 py-2 text-base text-ink outline-none"
            onChangeText={setDraft}
            onSubmitEditing={add}
            placeholder="Todo hinzufügen, z. B. Arzt 14 Uhr"
            placeholderTextColor={tokens.inkMuted}
            value={draft}
          />
          <Pressable
            accessibilityLabel="Todo an diesem Tag hinzufügen"
            accessibilityRole="button"
            accessibilityState={{ disabled: !canAdd }}
            className={`size-9 items-center justify-center rounded-sm ${canAdd ? "bg-accent" : "bg-line"}`}
            disabled={!canAdd}
            onPress={add}
          >
            <Plus color={canAdd ? tokens.onAccent : tokens.inkMuted} size={18} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
