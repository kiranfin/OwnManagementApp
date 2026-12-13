import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { UniCourse } from "../../types";
import { courseCoverage, kindsLine } from "../../utils/uniCourses";
import { Button } from "../ui/Button";
import { ChevronRight, Plus } from "../ui/icons";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";

const COVERAGE_TONE = { muted: "muted", success: "success", warning: "warning" } as const;

type UniSubjectListProps = {
  courses: UniCourse[];
  onAdd: () => void;
  onCreateDeadline: (course: UniCourse) => void;
  onNoDeadlines: (course: UniCourse) => void;
  onOpen: (course: UniCourse) => void;
};

/** The Fächer tab: every course with its coverage line, the button for a new one, and a warning for courses that have exercises but no deadlines. */
export function UniSubjectList({ courses, onAdd, onCreateDeadline, onNoDeadlines, onOpen }: UniSubjectListProps) {
  const tokens = useTokens();
  const flagged = courses.filter((course) => course.flags.includes("NO_DEADLINES_FROM_ILIAS") && !course.noDeadlines);

  return (
    <View className="gap-3">
      <ListGroup>
        {courses.map((course) => {
          const coverage = courseCoverage(course);

          return (
            <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 py-3 pl-4 pr-3 active:opacity-70" key={course.id} onPress={() => onOpen(course)}>
              <UniCourseTile abbreviation={course.abbreviation} color={course.color} />
              <View className="min-w-0 flex-1 gap-0.5">
                <Text numberOfLines={1} variant="h6">
                  {course.title}
                </Text>
                <Text numberOfLines={1} tone="muted" variant="bodyS">
                  {kindsLine(course)}
                </Text>
                <Text tone={COVERAGE_TONE[coverage.tone]} variant="labelS">
                  {coverage.label}
                </Text>
              </View>
              <ChevronRight color={tokens.inkFaint} size={18} />
            </Pressable>
          );
        })}
      </ListGroup>

      <Button block icon={Plus} onPress={onAdd} variant="secondary">
        Fach hinzufügen
      </Button>

      {flagged.map((course) => (
        <View className="gap-2.5 rounded-md bg-warning-soft p-3.5" key={course.id}>
          <Text tone="warning" variant="labelS">
            {`${course.title}: keine Abgaben aus ILIAS`}
          </Text>
          <Text variant="bodyS">Für dieses Fach kommt nichts aus ILIAS. Gibt es Abgaben, legst du sie hier an, sonst blendest du den Hinweis aus.</Text>
          <View className="flex-row gap-2">
            <Button onPress={() => onCreateDeadline(course)} size="sm" variant="outline">
              Abgabe anlegen
            </Button>
            <Button onPress={() => onNoDeadlines(course)} size="sm" variant="ghost">
              Hat keine Abgaben
            </Button>
          </View>
        </View>
      ))}
    </View>
  );
}
