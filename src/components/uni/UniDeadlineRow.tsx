import { View } from "react-native";
import { Todo, UniCourseRef } from "../../types";
import { deadlinePill, deadlineWhen } from "../../utils/uniDeadlines";
import { uniTone } from "../../utils/uni";
import { TodoCheck } from "../ui/Checkbox";
import { StatusPill } from "../ui/StatusPill";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type UniDeadlineRowProps = {
  /** Left out in the course page, where the course is known. */
  course?: UniCourseRef;
  now: Date;
  onToggle: (todo: Todo) => void;
  todo: Todo;
};

/** A submission: check, title, course chip with the due time, and the countdown pill. A removed one says so quietly. */
export function UniDeadlineRow({ course, now, onToggle, todo }: UniDeadlineRowProps) {
  const done = todo.status === "DONE";
  const pill = deadlinePill(todo, now);

  return (
    <View className="min-h-14 flex-row items-center gap-1 pl-1 pr-4">
      <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={done} onPress={() => onToggle(todo)} overdue={pill.tone === "danger"} />
      <View className="min-w-0 flex-1 gap-0.5 py-2.5">
        <Text className={done ? "line-through" : ""} numberOfLines={1} tone={done ? "muted" : "ink"} variant="body">
          {todo.title}
        </Text>
        <View className="flex-row items-center gap-1.5">
          {course ? <Tag label={course.abbreviation} tone={uniTone(course.color)} /> : null}
          <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
            {deadlineWhen(todo)}
          </Text>
        </View>
        {todo.sourceMissingAt && !done ? (
          <Text tone="faint" variant="caption">
            Nicht mehr in ILIAS
          </Text>
        ) : null}
      </View>
      <StatusPill label={pill.label} tone={pill.tone} />
    </View>
  );
}
