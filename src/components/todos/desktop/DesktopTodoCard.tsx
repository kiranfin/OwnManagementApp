import { Pressable, View } from "react-native";
import { useCourseColors } from "../../../hooks/useUni";
import { Todo } from "../../../types";
import { toIsoDate } from "../../../utils/todoDates";
import { Text } from "../../ui/Text";
import { TodoWeekdayLabels } from "../TodoWeekRow";
import { useTwoWeeks } from "../useTwoWeeks";
import { DesktopWeekRow } from "./DesktopWeekRow";
import { TodoMenuActions, useTodoMenu } from "./todoMenu";

/** Fixed height of one week row on Heute, entries that do not fit are cut off. */
const ROW_HEIGHT = 110;

type DesktopTodoCardProps = {
  actions: TodoMenuActions;
  onOpen: (todo: Todo) => void;
  onPickDay: (day: Date) => void;
  onShowAll: () => void;
  todos: Todo[];
};

/**
 * Todos on Heute in the Windows app: this week and next week, the chips without times so the titles get the room. A day or
 * an entry opens Todos with its side panel.
 */
export function DesktopTodoCard({ actions, onOpen, onPickDay, onShowAll, todos }: DesktopTodoCardProps) {
  const openMenu = useTodoMenu(actions);
  const courseColors = useCourseColors();
  const { byDay, counts, isPast, layouts, today, weeks } = useTwoWeeks(todos);

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface px-2.5 pt-1.5">
      <View className="flex-row items-center gap-2 pl-1.5">
        <Text variant="h5">Todos</Text>
        <Text className="flex-1" tabular tone="muted" variant="bodyS">
          {`${counts.open} offen`}
          {counts.overdue ? <Text tone="danger" variant="bodyS">{`, ${counts.overdue} drüber`}</Text> : null}
        </Text>
        <Pressable accessibilityRole="link" className="min-h-11 justify-center px-1.5" onPress={onShowAll}>
          <Text tone="accent" variant="labelS">
            Alle
          </Text>
        </Pressable>
      </View>

      <TodoWeekdayLabels />
      {weeks.map((week, index) => (
        <DesktopWeekRow
          byDay={byDay}
          courseColors={courseColors}
          isDimmed={isPast}
          key={toIsoDate(week[0])}
          layout={layouts[index]}
          onMenu={openMenu}
          onOpen={onOpen}
          onPickDay={onPickDay}
          rowHeight={ROW_HEIGHT}
          selectedDay={null}
          selectedId={null}
          today={today}
          week={week}
        />
      ))}
    </View>
  );
}
