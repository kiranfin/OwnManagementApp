import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { undatedLabel } from "../../utils/lectureLabels";
import { UndatedSubject } from "../../utils/lectures";
import { ChevronRight } from "../ui/icons";
import { PRESS_SCALE, PressableScale } from "../ui/PressableScale";
import { ProgressBar } from "../ui/ProgressBar";
import { Text } from "../ui/Text";
import { UniCourseTile } from "../uni/UniCourseTile";
import { useCourseTones } from "./useCourseTones";

type LectureUndatedListProps = { now: Date; onOpen: (subject: UndatedSubject) => void; subjects: UndatedSubject[] };

/** "Ohne Woche": subjects that only count how many of their lectures are read. */
export function LectureUndatedList({ now, onOpen, subjects }: LectureUndatedListProps) {
  const tokens = useTokens();
  const tones = useCourseTones();

  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="px-1" tone="muted" variant="labelS">
        Ohne Woche
      </Text>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {subjects.map((entry, index) => {
          const { course, id, title } = entry.subject;
          const name = course?.title ?? title;
          const color = course?.color ?? "STONE";

          return (
            <PressableScale
              accessibilityLabel={`${name}, ${undatedLabel(entry, now)}`}
              accessibilityRole="button"
              className={`flex-row items-center gap-3 px-4 py-3 ${index > 0 ? "border-t border-line" : ""}`}
              key={id}
              onPress={() => onOpen(entry)}
              pressedScale={PRESS_SCALE.row}
            >
              <UniCourseTile abbreviation={course?.abbreviation ?? title.slice(0, 3)} color={color} />
              <View className="min-w-0 flex-1 gap-1">
                <Text numberOfLines={1} variant="h6">
                  {name}
                </Text>
                <ProgressBar color={tones(color).ink} thin value={entry.read / entry.total} />
                <Text numberOfLines={1} tone="muted" variant="bodyS">
                  {undatedLabel(entry, now)}
                </Text>
              </View>
              <ChevronRight color={tokens.lineStrong} size={20} />
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
