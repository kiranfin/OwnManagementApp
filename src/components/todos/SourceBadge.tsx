import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TodoSource } from "../../types";
import { CalendarDays } from "../ui/icons";
import { Text } from "../ui/Text";

const SOURCE_LABELS: Record<TodoSource, string> = {
  samsung: "Samsung"
};

/** Small stone tag that shows where a read-only entry comes from. Normal todos have no badge. */
export function SourceBadge({ source }: { source: TodoSource }) {
  const tokens = useTokens();

  return (
    <View className="h-5 flex-row items-center gap-1 self-start rounded-xs bg-tag-stone px-1.5">
      <CalendarDays color={tokens.tagStoneText} size={11} />
      <Text className="text-tag-stone-text" numberOfLines={1} variant="caption">
        {SOURCE_LABELS[source]}
      </Text>
    </View>
  );
}
