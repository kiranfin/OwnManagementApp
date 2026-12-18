import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { UniNextUp } from "../../utils/uniWeek";
import { Flag } from "../ui/icons";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";
import { PressableScale } from "../ui/PressableScale";

/** Submissions due today have no single course, they get a flag on a warning tile instead. */
function DueTile() {
  const tokens = useTokens();

  return (
    <View className="size-10 items-center justify-center rounded-sm bg-warning-soft">
      <Flag color={tokens.warningText} size={20} />
    </View>
  );
}

/** The next thing under the week: tile, what and where, and the big time or day count with a countdown. Opens the Uni page. */
export function TodayUniNextRow({ next, onPress }: { next: UniNextUp; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityLabel={`${next.title}, ${next.detail}, ${next.value}, ${next.when}`}
      accessibilityRole="button"
      className="min-h-14 flex-row items-center gap-2.5 rounded-md bg-surface px-3 py-2.5"
      onPress={onPress}
    >
      {next.course ? <UniCourseTile {...next.course} /> : <DueTile />}
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="labelS">
          {next.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {next.detail}
        </Text>
      </View>
      <View className="items-end">
        <Text tabular variant="h5">
          {next.value}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="caption">
          {next.when}
        </Text>
      </View>
    </PressableScale>
  );
}
