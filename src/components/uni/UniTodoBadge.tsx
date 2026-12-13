import { View } from "react-native";
import { useUniCourses } from "../../hooks/useUni";
import { Todo } from "../../types";
import { uniTone } from "../../utils/uni";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

/** True for a todo that belongs to a Uni course or that ILIAS no longer lists. */
export const hasUniBadge = (todo: Todo) => Boolean(todo.uniCourseId) || Boolean(todo.sourceMissingAt);

/**
 * The course chip of a submission in the todo lists, and a quiet "Nicht mehr in ILIAS" when the deadline disappeared
 * from the feed. The courses come from the shared Uni query, which only runs when a todo carries a course.
 */
export function UniTodoBadge({ todo }: { todo: Todo }) {
  const courses = useUniCourses();
  const course = courses.data?.find((entry) => entry.id === todo.uniCourseId);

  return (
    <View className="flex-row items-center gap-1.5">
      {course ? <Tag label={course.abbreviation} tone={uniTone(course.color)} /> : null}
      {todo.sourceMissingAt && todo.status === "OPEN" ? (
        <Text tone="faint" variant="caption">
          Nicht mehr in ILIAS
        </Text>
      ) : null}
    </View>
  );
}
