import { View } from "react-native";
import { Todo, UniCourseRef } from "../../types";
import { formatClock } from "../../utils/todoDates";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";

type UniWeekDeadlineProps = { course: UniCourseRef; todo: Todo; due: string };

/** A submission on its day in the week list: the tile, the title and the time with "Frist" in place of a time range. */
export function UniWeekDeadline({ course, due, todo }: UniWeekDeadlineProps) {
  const done = todo.status === "DONE";

  return (
    <View className="min-h-14 flex-row items-center gap-3 px-4 py-2.5">
      <UniCourseTile {...course} />
      <View className="min-w-0 flex-1">
        <Text className={done ? "line-through" : ""} numberOfLines={1} tone={done ? "muted" : "ink"} variant="h6">
          {todo.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          Abgabe in ILIAS
        </Text>
      </View>
      <View className="items-end">
        <Text tabular variant="labelS">
          {formatClock(due)}
        </Text>
        <Text tone="warning" variant="caption">
          Frist
        </Text>
      </View>
    </View>
  );
}
