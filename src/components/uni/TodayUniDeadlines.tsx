import { View } from "react-native";
import { UniTodayDeadline } from "../../types";
import { formatClock, formatDayLabel } from "../../utils/todoDates";
import { countdownLabel } from "../../utils/uni";
import { Button } from "../ui/Button";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";
import { NO_COURSE_TILE } from "../../utils/uniCourses";

const tileOf = (deadline: UniTodayDeadline) => (deadline.abbreviation && deadline.color ? { abbreviation: deadline.abbreviation, color: deadline.color } : NO_COURSE_TILE);

type TodayUniDeadlinesProps = {
  deadlines: UniTodayDeadline[];
  now: Date;
  /** When given, every row has an "Erledigt" button (the face for deadlines due today). */
  onComplete?: (deadline: UniTodayDeadline) => void;
};

/** The near submissions on a white card inside the widget: tile, title and either the due time with a pill or "Erledigt". */
export function TodayUniDeadlines({ deadlines, now, onComplete }: TodayUniDeadlinesProps) {
  if (!deadlines.length) return null;

  return (
    <View className="rounded-md bg-surface px-3 py-1">
      {deadlines.map((deadline, index) => (
        <View className={`min-h-12 flex-row items-center gap-2.5 py-1.5 ${index > 0 ? "border-t border-line" : ""}`} key={deadline.todoId}>
          <UniCourseTile {...tileOf(deadline)} size={32} />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} variant="labelS">
              {deadline.title}
            </Text>
            {onComplete ? null : (
              <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
                {`${formatDayLabel(deadline.dueAt)}, ${formatClock(deadline.dueAt)}`}
              </Text>
            )}
          </View>
          {onComplete ? (
            <Button onPress={() => onComplete(deadline)} size="sm" variant="secondary">
              Erledigt
            </Button>
          ) : (
            <StatusPill label={countdownLabel(deadline.dueAt, now)} tone="warning" />
          )}
        </View>
      ))}
    </View>
  );
}
