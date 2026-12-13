import { View } from "react-native";
import { UniCourse } from "../../types";
import { dayDiff, formatClock, formatDayLabel } from "../../utils/todoDates";
import { Text } from "../ui/Text";

type UniExamHeroProps = { course: UniCourse & { exam: NonNullable<UniCourse["exam"]> }; now: Date };

/** The next exam in the module tone: the days left, the course, the day, the time and the room. */
export function UniExamHero({ course, now }: UniExamHeroProps) {
  const days = dayDiff(course.exam.startAt, now);

  return (
    <View className="flex-row items-center gap-4 rounded-lg bg-tag-green p-5">
      <View className="min-w-[76px] items-center">
        <Text className="text-tag-green-text" tabular variant="numeral">
          {days}
        </Text>
        <Text className="text-tag-green-text" variant="labelS">
          {days === 1 ? "Tag" : "Tage"}
        </Text>
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-tag-green-text" variant="caption">
          NÄCHSTE PRÜFUNG
        </Text>
        <Text className="text-tag-green-text" numberOfLines={2} variant="h6">
          {course.title}
        </Text>
        <Text className="text-tag-green-text" tabular variant="bodyS">
          {`${formatDayLabel(course.exam.startAt)}, ${formatClock(course.exam.startAt)}`}
        </Text>
        {course.exam.location ? (
          <Text className="text-tag-green-text" variant="bodyS">
            {course.exam.location}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
