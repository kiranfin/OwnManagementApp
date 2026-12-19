import { View } from "react-native";
import { Todo, UniCourse, UniEvent } from "../../types";
import { formatDayLabel, isSameDay, toIsoDate } from "../../utils/todoDates";
import { groupByDay } from "../../utils/uni";
import { deadlineDue } from "../../utils/uniDeadlines";
import { NO_COURSE_TILE } from "../../utils/uniCourses";
import { weekLabel } from "../../utils/uniEvents";
import { DaySwipe } from "../ui/DaySwipe";
import { CalendarDays, ChevronLeft, ChevronRight } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ListGroup } from "../ui/ListGroup";
import { StateView } from "../ui/StateView";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { UniEventRow } from "./UniEventRow";
import { UniWeekDeadline } from "./UniWeekDeadline";

type UniWeekListProps = {
  courses: Map<string, UniCourse>;
  deadlines: Todo[];
  events: UniEvent[];
  now: Date;
  /** Opens a submission to edit it. */
  onOpenDeadline: (todo: Todo) => void;
  /** -1 for the week before, 1 for the next one. */
  onShift: (weeks: number) => void;
  /** The events still belong to the last week while the new one loads. */
  pending: boolean;
  weekStart: Date;
};

/** The week from Monday: a switcher and one block per day that has dates or submissions. Swiping the list changes the week. */
export function UniWeekList({ courses, deadlines, events, now, onOpenDeadline, onShift, pending, weekStart }: UniWeekListProps) {
  const dueEntries = deadlines.map((todo) => ({ startAt: deadlineDue(todo) ?? "", todo }));
  const eventDays = groupByDay(events, weekStart);
  const dueDays = groupByDay(dueEntries, weekStart);
  const days = eventDays.map((day, index) => ({ ...day, due: dueDays[index].items })).filter((day) => day.items.length || day.due.length);

  return (
    <DaySwipe onStep={onShift} pageKey={toIsoDate(weekStart)} pending={pending}>
      <View className="flex-row items-center gap-1">
        <IconButton accessibilityLabel="Vorige Woche" icon={ChevronLeft} onPress={() => onShift(-1)} tone="plain" />
        <Text className="flex-1 text-center" tabular variant="h6">
          {weekLabel(weekStart)}
        </Text>
        <IconButton accessibilityLabel="Nächste Woche" icon={ChevronRight} onPress={() => onShift(1)} tone="plain" />
      </View>

      {days.length === 0 ? <StateView icon={CalendarDays} message="Für diese Woche gibt es keine Termine und keine Abgaben." title="Nichts in dieser Woche" /> : null}

      {days.map((day) => {
        const today = isSameDay(day.date, now);

        return (
          <View className="gap-2" key={day.key}>
            <View className="flex-row items-center gap-2 px-1">
              <Text tone={today ? "accent" : "muted"} variant="labelS">
                {formatDayLabel(day.date)}
              </Text>
              {today ? <StatusPill label="Heute" tone="accent" /> : null}
            </View>
            <ListGroup>
              {day.items.map((event) => (
                <UniEventRow event={event} key={event.id} />
              ))}
              {day.due.map(({ startAt, todo }) => (
                <UniWeekDeadline course={(todo.uniCourseId && courses.get(todo.uniCourseId)) || NO_COURSE_TILE} due={startAt} key={todo.id} onOpen={onOpenDeadline} todo={todo} />
              ))}
            </ListGroup>
          </View>
        );
      })}
    </DaySwipe>
  );
}
