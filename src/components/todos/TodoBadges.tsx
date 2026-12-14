import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { subtaskCountLabel } from "../../utils/subtasks";
import { Repeat, SquareCheck } from "../ui/icons";
import { Text } from "../ui/Text";
import { hasUniBadge, UniTodoBadge } from "../uni/UniTodoBadge";
import { isRepeating } from "./recurrence";

/** True when the todo has something for `TodoBadges` to show. */
export function hasTodoBadges(todo: Todo): boolean {
  return isRepeating(todo) || Boolean(subtaskCountLabel(todo)) || hasUniBadge(todo);
}

/**
 * Small repeat icon, the subtask progress ("2/5") and the course of a Uni submission for list rows and the calendar. Caption sized, so it fits into
 * the meta line of a row and never makes the row taller.
 */
export function TodoBadges({ todo }: { todo: Todo }) {
  const tokens = useTokens();
  const count = subtaskCountLabel(todo);
  const repeating = isRepeating(todo);

  if (!repeating && !count && !hasUniBadge(todo)) return null;

  return (
    <View className="flex-row items-center gap-1.5">
      {hasUniBadge(todo) ? <UniTodoBadge todo={todo} /> : null}
      {repeating ? <Repeat accessibilityLabel="Wiederholt sich" color={tokens.inkMuted} size={12} /> : null}
      {count ? (
        <View accessibilityLabel={`Unteraufgaben ${count}`} className="flex-row items-center gap-0.5">
          <SquareCheck color={tokens.inkMuted} size={12} />
          <Text tabular tone="muted" variant="caption">
            {count}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
