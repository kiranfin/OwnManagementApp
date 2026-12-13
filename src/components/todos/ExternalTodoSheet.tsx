import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { formatRangeWithTimes } from "../../utils/todoRange";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Clock, ListTodo, TextAlignStart, X } from "../ui/icons";
import { Text } from "../ui/Text";
import { SourceBadge } from "./SourceBadge";
import { todoSheetContent } from "./todoSheetLayout";

/**
 * Read-only detail view for entries that come from the device calendar. "Als Todo übernehmen" turns the
 * entry into a real todo; the calendar entry is hidden from then on.
 */
export function ExternalTodoSheet({
  onClose,
  onTakeOver,
  takingOver = false,
  todo
}: {
  onClose: () => void;
  onTakeOver?: (todo: Todo) => void;
  takingOver?: boolean;
  todo: Todo;
}) {
  const tokens = useTokens();
  const when = formatRangeWithTimes(todo);

  return (
    <BottomSheet onClose={onClose}>
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <View className="flex-row items-center justify-between">
          {todo.source ? <SourceBadge source={todo.source} /> : <View />}
          <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
        </View>

        <Text variant="h3">{todo.title}</Text>

        {when ? (
          <View className="flex-row items-start gap-2">
            <Clock color={tokens.inkMuted} size={16} />
            <Text className="flex-1" tone="soft" variant="body">
              {when}
            </Text>
          </View>
        ) : null}

        {todo.description ? (
          <View className="flex-row items-start gap-2">
            <TextAlignStart color={tokens.inkMuted} size={16} />
            <Text className="flex-1" tone="soft" variant="body">
              {todo.description}
            </Text>
          </View>
        ) : null}

        <Text tone="muted" variant="bodyS">
          {onTakeOver
            ? "Dieser Termin kommt aus deinem Samsung Kalender. Übernimm ihn als Todo, um Lane, Erinnerung und den Rest selbst zu setzen."
            : "Dieser Termin kommt aus deinem Samsung Kalender. Änderungen machst du dort."}
        </Text>

        {onTakeOver ? (
          <Button block icon={ListTodo} loading={takingOver} onPress={() => onTakeOver(todo)}>
            Als Todo übernehmen
          </Button>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
