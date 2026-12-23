import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TodoSource, UserColor } from "../../types";
import { CalendarDays, IconComponent } from "../ui/icons";
import { PaddleIcon } from "../ui/PaddleIcon";
import { tagInk } from "../ui/tagInk";
import { Text } from "../ui/Text";
import { useColorLook } from "../ui/useColorLook";

const SOURCES: Record<TodoSource, { icon: IconComponent; label: string }> = {
  samsung: { icon: CalendarDays, label: "Samsung" },
  tischtennis: { icon: PaddleIcon, label: "Tischtennis" }
};

/** The icon in front of a read only entry, where a todo has its check: the paddle in the team color, a gray calendar for Samsung. */
export function SourceIcon({ color, source }: { color?: UserColor; source: TodoSource }) {
  const tokens = useTokens();
  const Icon = SOURCES[source].icon;
  return <Icon color={color ? tagInk(tokens, color) : tokens.inkMuted} size={20} />;
}

/** Small tag that shows where a read only entry comes from, in the team color for a match, else stone. Normal todos have none. */
export function SourceBadge({ color = "STONE", source }: { color?: UserColor; source: TodoSource }) {
  const tokens = useTokens();
  const look = useColorLook()(color);
  const Icon = SOURCES[source].icon;

  return (
    <View className={`h-5 flex-row items-center gap-1 self-start rounded-xs px-1.5 ${look.box}`} style={look.boxStyle}>
      <Icon color={tagInk(tokens, color)} size={11} />
      <Text className={look.text} style={look.textStyle} numberOfLines={1} variant="caption">
        {SOURCES[source].label}
      </Text>
    </View>
  );
}
