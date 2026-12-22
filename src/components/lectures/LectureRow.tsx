import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { entryMeta, entrySpokenLabel, entryTitle } from "../../utils/lectureLabels";
import { LectureEntry } from "../../utils/lectures";
import { Check, Clock } from "../ui/icons";
import { PRESS_SCALE, PressableScale } from "../ui/PressableScale";
import { ProgressRing } from "../ui/ProgressRing";
import { Text } from "../ui/Text";
import { UniCourseTile } from "../uni/UniCourseTile";

const RING = 22;

function StateIcon({ entry }: { entry: LectureEntry }) {
  const tokens = useTokens();

  if (entry.state === "read") return <Check color={tokens.successText} size={20} />;
  if (entry.state === "upcoming") return <Clock color={tokens.lineStrong} size={20} />;
  if (entry.state === "open") {
    return <ProgressRing color={tokens.accent} size={RING} stroke={3} trackColor={tokens.lineStrong} value={entry.slot.lecture?.position ?? 0} />;
  }
  return (
    <Svg height={RING} width={RING}>
      <Circle cx={RING / 2} cy={RING / 2} fill="none" r={9} stroke={tokens.lineStrong} strokeDasharray="3 3" strokeWidth={2} />
    </Svg>
  );
}

/** One lecture date in a week: course tile, title, day and state. */
export function LectureRow({ entry, onPress }: { entry: LectureEntry; onPress: (entry: LectureEntry) => void }) {
  const { course, title } = entry.subject;
  const quiet = entry.state === "read" || entry.state === "upcoming";

  return (
    <PressableScale
      accessibilityLabel={entrySpokenLabel(entry)}
      accessibilityRole="button"
      className="min-h-[60px] flex-row items-center gap-3 border-t border-line px-4 py-2"
      onPress={() => onPress(entry)}
      pressedScale={PRESS_SCALE.row}
    >
      <UniCourseTile abbreviation={course?.abbreviation ?? title.slice(0, 3)} color={course?.color ?? "STONE"} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} tone={quiet ? "muted" : "ink"} variant="h6">
          {entryTitle(entry)}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {entryMeta(entry)}
        </Text>
      </View>
      <StateIcon entry={entry} />
    </PressableScale>
  );
}
