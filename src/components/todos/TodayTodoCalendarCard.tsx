import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTodoDayPopup } from "../../hooks/useTodoDayPopup";
import { useCourseColors } from "../../hooks/useUni";
import { Todo } from "../../types";
import { buildWeeks, groupTodosByDay, layoutWeekBars, startOfWeek } from "../../utils/calendarGrid";
import { parseIsoDate, startOfDay, toIsoDate } from "../../utils/todoDates";
import { openTodoCounts } from "../../utils/todoRange";
import { Text } from "../ui/Text";
import { TodoDayModal } from "./TodoDayModal";
import { TODO_CHIP_SIZES, TodoWeekdayLabels, TodoWeekRow } from "./TodoWeekRow";

/** Fixed height of one week row on Heute. Entries that do not fit are cut off, like in the Todos calendar. */
const ROW_HEIGHT = 80;
const DEFAULT_LANE = "MAIN";

type TodayTodoCalendarCardProps = {
  onCreate: (input: CreateTodoInput, onCreated: () => void) => void;
  onDelete: (todo: Todo) => void;
  onMoveToTomorrow: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onShowAll: () => void;
  onToggle: (todo: Todo) => void;
  todos: Todo[];
};

/**
 * Todos on Heute: this week and next week in the calendar look of the Todos screen, days that passed greyed,
 * no filters. Tapping a day opens the same day popup as the calendar.
 */
export function TodayTodoCalendarCard({ onCreate, onDelete, onMoveToTomorrow, onOpen, onShowAll, onToggle, todos }: TodayTodoCalendarCardProps) {
  const popup = useTodoDayPopup(onOpen);
  const courseColors = useCourseColors();
  const today = new Date();
  const todayKey = toIsoDate(today);
  // Keyed on the date, so the weeks are rebuilt once the day changes and not on every render.
  const weeks = useMemo(() => buildWeeks("twoWeeks", startOfWeek(parseIsoDate(todayKey) ?? new Date())), [todayKey]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);
  const layouts = useMemo(() => weeks.map((week) => layoutWeekBars(week, todos)), [todos, weeks]);
  const counts = openTodoCounts(todos, today);
  const todayStart = startOfDay(today).getTime();

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface px-2.5 pb-1.5 pt-1.5">
      <View className="flex-row items-center gap-2 pl-1.5">
        <Text className="flex-1" variant="h5">
          Todos
        </Text>
        <Text tabular tone="muted" variant="bodyS">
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
        <TodoWeekRow
          byDay={byDay}
          chip={TODO_CHIP_SIZES.regular}
          courseColors={courseColors}
          isDimmed={(day) => day.getTime() < todayStart}
          key={toIsoDate(week[0])}
          layout={layouts[index]}
          onPickDay={popup.openDay}
          rowHeight={ROW_HEIGHT}
          selectedDay={popup.selectedDay}
          today={today}
          week={week}
        />
      ))}

      <TodoDayModal
        day={popup.day}
        defaultLane={DEFAULT_LANE}
        onClose={popup.close}
        onCreate={onCreate}
        onDelete={onDelete}
        onDismiss={popup.flushPendingOpen}
        onMoveToTomorrow={onMoveToTomorrow}
        onOpen={popup.openTodo}
        onToggle={onToggle}
        todos={popup.day ? byDay.get(toIsoDate(popup.day)) ?? [] : []}
        visible={popup.open}
      />
    </View>
  );
}
