import { View } from "react-native";
import { UniCourse } from "../../types";
import { LinkGroup, linkSummary, uniTone } from "../../utils/uni";
import { Button } from "../ui/Button";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type UniAssignedRowProps = {
  /** The course the object belongs to. Missing for an ignored object. */
  course?: UniCourse;
  group: LinkGroup;
  /** Takes the object back to "Offen" (changing a choice, or fetching an ignored object back). */
  onReopen: (group: LinkGroup) => void;
  reopenLabel: string;
};

/** A row of the assigned and ignored sections: label, summary, the course tag and the way back. */
export function UniAssignedRow({ course, group, onReopen, reopenLabel }: UniAssignedRowProps) {
  return (
    <View className="min-h-14 flex-row items-center gap-3 py-2.5 pl-4 pr-1">
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={2} tone={course ? "ink" : "soft"} variant="labelS">
          {group.label}
        </Text>
        <Text tone="muted" variant="bodyS">
          {linkSummary(group)}
        </Text>
      </View>
      {course ? <Tag label={course.abbreviation} tone={uniTone(course.color)} /> : null}
      <Button onPress={() => onReopen(group)} size="sm" variant="ghost">
        {reopenLabel}
      </Button>
    </View>
  );
}
