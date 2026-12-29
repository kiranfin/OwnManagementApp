import { View } from "react-native";
import { UniCourse } from "../../../types";
import { formatClock, formatDayLabel } from "../../../utils/todoDates";
import { courseCoverage, kindLabel, slotStart } from "../../../utils/uniCourses";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { X } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { Text } from "../../ui/Text";
import { UniCourseTile } from "../UniCourseTile";

type DesktopCourseCardProps = {
  course: UniCourse;
  onClose: () => void;
  onCreateDeadline: (course: UniCourse) => void;
  onNoDeadlines: (course: UniCourse) => void;
  onOpen: (course: UniCourse) => void;
};

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row gap-3">
      <Text className="w-24" tone="muted" variant="bodyS">
        {label}
      </Text>
      <Text className="min-w-0 flex-1" variant="labelS">
        {value}
      </Text>
    </View>
  );
}

/** The picked course beside the timetable: when it takes place, its submissions, its exam and the way to its page. */
export function DesktopCourseCard({ course, onClose, onCreateDeadline, onNoDeadlines, onOpen }: DesktopCourseCardProps) {
  const slots = course.slots.map((slot) => `${slotStart(slot)} ${kindLabel(slot.kind)}`).join(", ");
  const flagged = course.flags.includes("NO_DEADLINES_FROM_ILIAS") && !course.noDeadlines;

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <UniCourseTile abbreviation={course.abbreviation} color={course.color} />
        <IconButton accessibilityLabel="Fach ausblenden" icon={X} onPress={onClose} size={18} tone="plain" />
      </View>
      <Text variant="h5">{course.title}</Text>
      <View className="gap-1.5">
        <Fact label="Termine" value={slots || "Noch keine Termine"} />
        <Fact label="Abgaben" value={courseCoverage(course).label} />
        <Fact label="Prüfung" value={course.exam ? `${formatDayLabel(course.exam.startAt)}, ${formatClock(course.exam.startAt)}` : "Keine"} />
      </View>
      {flagged ? (
        <View className="gap-2 rounded-sm bg-warning-soft p-3">
          <Text variant="bodyS">Für dieses Fach kommt nichts aus ILIAS. Gibt es Abgaben, legst du sie hier an, sonst blendest du den Hinweis aus.</Text>
          <Button onPress={() => onNoDeadlines(course)} size="sm" variant="ghost">
            Hat keine Abgaben
          </Button>
        </View>
      ) : null}
      <View className="flex-row gap-2">
        <Button onPress={() => onOpen(course)} size="sm" variant="secondary">
          Fach öffnen
        </Button>
        <Button onPress={() => onCreateDeadline(course)} size="sm" variant="ghost">
          Abgabe anlegen
        </Button>
      </View>
    </Card>
  );
}
